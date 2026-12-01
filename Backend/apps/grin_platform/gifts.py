"""Fulfill GRIN creator gift orders by granting digital Syndicate access."""

from __future__ import annotations

import logging
import secrets
from typing import Any

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from .catalog import find_product_by_variant, plan_slug_from_product, playlist_id_from_product
from .models import GrinFulfillment, GrinGiftOrder, _new_line_id

logger = logging.getLogger(__name__)


def _next_order_number() -> str:
  # Short numeric-ish string; uniqueness enforced on model.
  return str(10_000 + (secrets.randbelow(89_000_000)))


def build_line_items_from_request(raw_items: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], int, list[str]]:
  """
  Resolve variant_ids → response line_items + total minor units + grant plan/playlist hints.
  Returns (line_items, total_price, errors).
  """
  lines: list[dict[str, Any]] = []
  total = 0
  errors: list[str] = []
  for raw in raw_items or []:
    variant_id = str((raw or {}).get("variant_id") or "").strip()
    try:
      qty = int((raw or {}).get("quantity") or 0)
    except (TypeError, ValueError):
      qty = 0
    if not variant_id or qty < 1:
      errors.append(f"invalid line item: {raw}")
      continue
    product = find_product_by_variant(variant_id)
    if product is None:
      errors.append(f"unknown variant_id: {variant_id}")
      continue
    variant = next((v for v in (product.get("variants") or []) if str(v.get("id")) == variant_id), None)
    unit = int((variant or {}).get("price") or product.get("price") or 0)
    line = {
      "id": _new_line_id(),
      "product_id": product["id"],
      "variant_id": variant_id,
      "quantity": qty,
      "price": unit,
      "title": product.get("title") or product["id"],
    }
    sku = (variant or {}).get("sku")
    if sku:
      line["sku"] = str(sku)
    lines.append(line)
    total += unit * qty
  return lines, total, errors


@transaction.atomic
def create_gift_order(payload: dict[str, Any]) -> tuple[GrinGiftOrder, bool]:
  """Returns (order, created). Idempotent on metadata.source_identifier."""
  meta = payload.get("metadata") if isinstance(payload.get("metadata"), dict) else {}
  source_identifier = str(meta.get("source_identifier") or "").strip()
  if not source_identifier:
    raise ValueError("metadata.source_identifier is required")

  existing = GrinGiftOrder.objects.filter(source_identifier=source_identifier).first()
  if existing is not None:
    return existing, False

  customer = payload.get("customer") if isinstance(payload.get("customer"), dict) else {}
  email = str(customer.get("email") or "").strip().lower()
  if not email:
    raise ValueError("customer.email is required")

  shipping = payload.get("shipping_address") if isinstance(payload.get("shipping_address"), dict) else {}
  for field in ("address1", "city", "country_code", "zip"):
    if not str(shipping.get(field) or "").strip():
      raise ValueError(f"shipping_address.{field} is required")

  raw_lines = payload.get("line_items") if isinstance(payload.get("line_items"), list) else []
  line_items, total, errors = build_line_items_from_request(raw_lines)
  if errors:
    raise ValueError("; ".join(errors))
  if not line_items:
    raise ValueError("line_items must contain at least one valid item")

  financial = str(payload.get("financial_status") or "paid").strip().lower() or "paid"
  if financial in {c.value for c in GrinGiftOrder.FinancialStatus}:
    financial_status = financial
  else:
    financial_status = GrinGiftOrder.FinancialStatus.PAID

  order = GrinGiftOrder.objects.create(
    order_number=_next_order_number(),
    source_identifier=source_identifier,
    total_price=total,
    currency=(getattr(settings, "DEFAULT_CURRENCY", "usd") or "usd").upper()[:3],
    financial_status=financial_status,
    fulfillment_status=GrinGiftOrder.FulfillmentStatus.PENDING,
    customer_email=email,
    customer_first_name=str(customer.get("first_name") or "").strip(),
    customer_last_name=str(customer.get("last_name") or "").strip(),
    shipping_address=shipping,
    line_items=line_items,
    metadata=meta,
  )

  if financial_status == GrinGiftOrder.FinancialStatus.PAID:
    fulfill_digital_gift(order)
  return order, True


def fulfill_digital_gift(order: GrinGiftOrder) -> dict[str, Any]:
  """Grant digital access for line items and mark order fulfilled."""
  plan_slugs: list[str] = []
  playlist_ids: list[int] = []
  for line in order.line_items or []:
    product = None
    vid = str((line or {}).get("variant_id") or "")
    if vid:
      product = find_product_by_variant(vid)
    if product is None:
      continue
    pid = playlist_id_from_product(product)
    if pid is not None:
      playlist_ids.append(pid)
      continue
    slug = plan_slug_from_product(product)
    if slug:
      plan_slugs.append(slug)

  grant_result: dict[str, Any] = {"plans": plan_slugs, "playlists": playlist_ids}
  if plan_slugs or playlist_ids:
    try:
      from apps.portal.admin_grants import grant_access_by_email

      grant_result = grant_access_by_email(
        order.customer_email,
        plan_slugs=plan_slugs,
        playlist_ids=playlist_ids,
        duration_type="lifetime",
        create_user_if_missing=True,
      )
    except Exception as exc:
      logger.exception("GRIN gift grant failed order=%s email=%s", order.id, order.customer_email)
      grant_result = {"ok": False, "error": str(exc), "plans": plan_slugs, "playlists": playlist_ids}
      order.grant_result = grant_result
      order.save(update_fields=["grant_result", "updated_at"])
      return grant_result

  now = timezone.now()
  GrinFulfillment.objects.create(
    order=order,
    status=GrinFulfillment.Status.DELIVERED,
    carrier="digital",
    shipped_at=now,
  )
  order.fulfillment_status = GrinGiftOrder.FulfillmentStatus.FULFILLED
  order.grant_result = {**grant_result, "ok": True, "fulfilled_at": now.isoformat()}
  order.save(update_fields=["fulfillment_status", "grant_result", "updated_at"])
  return order.grant_result
