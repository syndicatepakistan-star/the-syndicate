from __future__ import annotations

from django.db import IntegrityError, transaction
from rest_framework import status
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.views import APIView

from .auth import GrinApiKeyAuthentication, IsGrinApiAuthenticated
from .catalog import (
  build_collections,
  build_products,
  get_product,
  products_for_collection,
)
from .gifts import create_gift_order
from .helpers import (
  as_decimal,
  body_fingerprint,
  pagination_slice,
  parse_iso,
  serialize_discount,
  serialize_fulfillment,
  serialize_order,
)
from .models import GrinDiscount, GrinGiftOrder
from .stripe_discounts import deactivate_stripe_promotion, sync_discount_to_stripe


class GrinPlatformAPIView(APIView):
  authentication_classes = [GrinApiKeyAuthentication]
  permission_classes = [IsGrinApiAuthenticated]
  # Always JSON — GRIN rejects browsable HTML if Accept prefers text/html.
  renderer_classes = [JSONRenderer]


def _limit_cursor(request) -> tuple[int, str | None]:
  try:
    limit = int(request.query_params.get("limit") or 50)
  except (TypeError, ValueError):
    limit = 50
  cursor = (request.query_params.get("cursor") or "").strip() or None
  return limit, cursor


class ProductsListView(GrinPlatformAPIView):
  def get(self, request):
    products = build_products()
    limit, cursor = _limit_cursor(request)
    page, pagination = pagination_slice(products, limit=limit, cursor=cursor)
    return Response({"products": page, "pagination": pagination})


class ProductDetailView(GrinPlatformAPIView):
  def get(self, request, product_id: str):
    product = get_product(product_id)
    if product is None:
      return Response({"detail": "Product not found"}, status=status.HTTP_404_NOT_FOUND)
    return Response(product)


class CollectionsListView(GrinPlatformAPIView):
  def get(self, request):
    collections = build_collections()
    limit, cursor = _limit_cursor(request)
    page, pagination = pagination_slice(collections, limit=limit, cursor=cursor)
    return Response({"collections": page, "pagination": pagination})


class CollectionProductsView(GrinPlatformAPIView):
  def get(self, request, collection_id: str):
    products = products_for_collection(collection_id)
    if not products and collection_id not in {c["id"] for c in build_collections()}:
      return Response({"detail": "Collection not found"}, status=status.HTTP_404_NOT_FOUND)
    limit, cursor = _limit_cursor(request)
    page, pagination = pagination_slice(products, limit=limit, cursor=cursor)
    return Response({"products": page, "pagination": pagination})


class DiscountsView(GrinPlatformAPIView):
  """GET /api/discounts + POST /api/discounts on the same path."""

  def get(self, request):
    rows = list(GrinDiscount.objects.all())
    serialized = [serialize_discount(r) for r in rows]
    limit, cursor = _limit_cursor(request)
    page, pagination = pagination_slice(serialized, limit=limit, cursor=cursor)
    return Response({"discounts": page, "pagination": pagination})

  def post(self, request):
    return _create_discount(request)


class DiscountDetailView(GrinPlatformAPIView):
  def get(self, request, discount_id: str):
    row = GrinDiscount.objects.filter(pk=discount_id).first()
    if row is None:
      return Response({"detail": "Discount not found"}, status=status.HTTP_404_NOT_FOUND)
    return Response({"discount": serialize_discount(row)})

  def patch(self, request, discount_id: str):
    row = GrinDiscount.objects.filter(pk=discount_id).first()
    if row is None:
      return Response({"detail": "Discount not found"}, status=status.HTTP_404_NOT_FOUND)
    payload = request.data if isinstance(request.data, dict) else {}
    dtype = str(payload.get("discount_type") or "").strip()
    if dtype not in (GrinDiscount.DiscountType.PERCENTAGE, GrinDiscount.DiscountType.FIXED_AMOUNT):
      return Response(
        {"detail": "discount_type must be percentage or fixed_amount"},
        status=status.HTTP_422_UNPROCESSABLE_ENTITY,
      )
    try:
      dvalue = as_decimal(payload.get("discount_value"))
    except ValueError:
      return Response({"detail": "invalid discount_value"}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
    if dvalue < 0:
      return Response({"detail": "discount_value must be >= 0"}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

    row.discount_type = dtype
    row.discount_value = dvalue
    # Optional fields accepted but OpenAPI notes only type+value are mutable; still allow schedule tweaks.
    if "starts_at" in payload:
      row.starts_at = parse_iso(payload.get("starts_at"))
    if "ends_at" in payload:
      row.ends_at = parse_iso(payload.get("ends_at"))
    if "usage_limit" in payload:
      try:
        row.usage_limit = int(payload.get("usage_limit")) if payload.get("usage_limit") is not None else None
      except (TypeError, ValueError):
        return Response({"detail": "invalid usage_limit"}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
    if "once_per_customer" in payload:
      row.once_per_customer = bool(payload.get("once_per_customer"))
    row.status = row.compute_status()
    row.save()
    return Response({"discount": serialize_discount(row)})

  def delete(self, request, discount_id: str):
    row = GrinDiscount.objects.filter(pk=discount_id).first()
    if row is None:
      # Idempotent: already gone
      return Response(status=status.HTTP_204_NO_CONTENT)
    if row.status != GrinDiscount.Status.INACTIVE:
      row.status = GrinDiscount.Status.INACTIVE
      row.save(update_fields=["status", "updated_at"])
      deactivate_stripe_promotion(row.stripe_promotion_code_id)
    return Response(status=status.HTTP_204_NO_CONTENT)


def _create_discount(request) -> Response:
  payload = request.data if isinstance(request.data, dict) else {}
  code = str(payload.get("code") or "").strip()
  dtype = str(payload.get("discount_type") or "").strip()
  if not code:
    return Response({"detail": "code is required"}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
  if dtype not in {c.value for c in GrinDiscount.DiscountType}:
    return Response({"detail": "invalid discount_type"}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
  try:
    dvalue = as_decimal(payload.get("discount_value"))
  except ValueError:
    return Response({"detail": "invalid discount_value"}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

  idem_key = (request.headers.get("Idempotency-Key") or request.META.get("HTTP_IDEMPOTENCY_KEY") or "").strip()[:255]
  if idem_key:
    existing = GrinDiscount.objects.filter(idempotency_key=idem_key).first()
    if existing is not None:
      if existing.raw_request and body_fingerprint(payload) != body_fingerprint(existing.raw_request):
        return Response(
          {"detail": "Idempotency-Key reused with a different body"},
          status=status.HTTP_422_UNPROCESSABLE_ENTITY,
        )
      return Response({"discount": serialize_discount(existing)}, status=status.HTTP_200_OK)

  if GrinDiscount.objects.filter(code__iexact=code).exists():
    return Response({"detail": "Discount code already exists"}, status=status.HTTP_409_CONFLICT)

  starts_at = parse_iso(payload.get("starts_at"))
  ends_at = parse_iso(payload.get("ends_at"))
  usage_limit = None
  if payload.get("usage_limit") is not None:
    try:
      usage_limit = int(payload.get("usage_limit"))
    except (TypeError, ValueError):
      return Response({"detail": "invalid usage_limit"}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

  min_purchase = None
  if payload.get("minimum_purchase_amount") is not None:
    try:
      min_purchase = int(payload.get("minimum_purchase_amount"))
    except (TypeError, ValueError):
      return Response({"detail": "invalid minimum_purchase_amount"}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

  stripe_ids = sync_discount_to_stripe(
    code=code,
    discount_type=dtype,
    discount_value=dvalue,
    title=str(payload.get("title") or ""),
    usage_limit=usage_limit,
    once_per_customer=bool(payload.get("once_per_customer")),
    ends_at_unix=int(ends_at.timestamp()) if ends_at else None,
  )

  try:
    with transaction.atomic():
      row = GrinDiscount.objects.create(
        code=code,
        title=str(payload.get("title") or "").strip(),
        discount_type=dtype,
        discount_value=dvalue,
        starts_at=starts_at,
        ends_at=ends_at,
        usage_limit=usage_limit,
        once_per_customer=bool(payload.get("once_per_customer")),
        minimum_purchase_amount=min_purchase,
        stripe_coupon_id=stripe_ids.get("coupon_id", ""),
        stripe_promotion_code_id=stripe_ids.get("promotion_code_id", ""),
        idempotency_key=idem_key,
        raw_request=payload,
        status=GrinDiscount.Status.ACTIVE,
      )
      row.status = row.compute_status()
      row.save(update_fields=["status", "updated_at"])
  except IntegrityError:
    return Response({"detail": "Discount code already exists"}, status=status.HTTP_409_CONFLICT)

  return Response({"discount": serialize_discount(row)}, status=status.HTTP_201_CREATED)


class OrdersView(GrinPlatformAPIView):
  """GET /api/orders + POST /api/orders on the same path."""

  def get(self, request):
    rows = list(GrinGiftOrder.objects.all())
    serialized = [serialize_order(r) for r in rows]
    limit, cursor = _limit_cursor(request)
    page, pagination = pagination_slice(serialized, limit=limit, cursor=cursor)
    return Response({"orders": page, "pagination": pagination})

  def post(self, request):
    payload = request.data if isinstance(request.data, dict) else {}
    try:
      order, created = create_gift_order(payload)
    except ValueError as exc:
      return Response({"detail": str(exc)}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
    except IntegrityError:
      meta = payload.get("metadata") if isinstance(payload.get("metadata"), dict) else {}
      sid = str(meta.get("source_identifier") or "").strip()
      order = GrinGiftOrder.objects.filter(source_identifier=sid).first()
      if order is None:
        return Response({"detail": "Could not create order"}, status=status.HTTP_409_CONFLICT)
      created = False
    code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
    return Response({"order": serialize_order(order)}, status=code)


class OrderDetailView(GrinPlatformAPIView):
  def get(self, request, order_id: str):
    row = GrinGiftOrder.objects.filter(pk=order_id).first()
    if row is None:
      return Response({"detail": "Order not found"}, status=status.HTTP_404_NOT_FOUND)
    return Response({"order": serialize_order(row)})


class OrderFulfillmentsView(GrinPlatformAPIView):
  def get(self, request, order_id: str):
    order = GrinGiftOrder.objects.filter(pk=order_id).first()
    if order is None:
      return Response({"detail": "Order not found"}, status=status.HTTP_404_NOT_FOUND)
    rows = list(order.fulfillments.all())
    return Response({"fulfillments": [serialize_fulfillment(r) for r in rows]})
