from __future__ import annotations

import base64
import json
from datetime import datetime
from decimal import Decimal, InvalidOperation
from typing import Any

from django.utils import timezone
from django.utils.dateparse import parse_datetime

from .models import GrinDiscount, GrinFulfillment, GrinGiftOrder


def iso_z(dt: datetime | None) -> str | None:
  if dt is None:
    return None
  if timezone.is_naive(dt):
    dt = timezone.make_aware(dt, timezone.utc)
  return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def parse_iso(value: Any) -> datetime | None:
  if value is None or value == "":
    return None
  if isinstance(value, datetime):
    return value if timezone.is_aware(value) else timezone.make_aware(value, timezone.utc)
  raw = str(value).strip()
  if not raw:
    return None
  dt = parse_datetime(raw.replace("Z", "+00:00"))
  if dt is None:
    return None
  if timezone.is_naive(dt):
    dt = timezone.make_aware(dt, timezone.utc)
  return dt


def as_decimal(value: Any) -> Decimal:
  try:
    return Decimal(str(value))
  except (InvalidOperation, TypeError, ValueError) as exc:
    raise ValueError("invalid number") from exc


def pagination_slice(items: list[Any], *, limit: int, cursor: str | None) -> tuple[list[Any], dict[str, Any]]:
  limit = max(1, min(int(limit or 50), 100))
  offset = 0
  if cursor:
    try:
      raw = base64.urlsafe_b64decode(cursor.encode("ascii")).decode("utf-8")
      offset = max(0, int(raw))
    except Exception:
      offset = 0
  page = items[offset : offset + limit]
  next_offset = offset + len(page)
  has_more = next_offset < len(items)
  pagination: dict[str, Any] = {"has_more": has_more}
  if has_more:
    pagination["next_cursor"] = base64.urlsafe_b64encode(str(next_offset).encode("utf-8")).decode("ascii")
  return page, pagination


def serialize_discount(row: GrinDiscount) -> dict[str, Any]:
  status = row.compute_status()
  if status != row.status:
    GrinDiscount.objects.filter(pk=row.pk).update(status=status)
    row.status = status
  raw_value = row.discount_value
  try:
    as_float = float(raw_value)
    discount_value: int | float = int(as_float) if as_float.is_integer() else as_float
  except (TypeError, ValueError):
    discount_value = float(raw_value)
  # Only required + commonly expected optional fields (OpenAPI additionalProperties: false).
  out: dict[str, Any] = {
    "id": row.id,
    "code": row.code,
    "status": status,
    "discount_type": row.discount_type,
    "discount_value": discount_value,
  }
  if row.title:
    out["title"] = row.title
  if row.starts_at:
    out["starts_at"] = iso_z(row.starts_at)
  if row.ends_at:
    out["ends_at"] = iso_z(row.ends_at)
  if row.usage_limit is not None:
    out["usage_limit"] = int(row.usage_limit)
  out["usage_count"] = int(row.usage_count or 0)
  out["once_per_customer"] = bool(row.once_per_customer)
  if row.minimum_purchase_amount is not None:
    out["minimum_purchase_amount"] = int(row.minimum_purchase_amount)
  return out


def serialize_fulfillment(row: GrinFulfillment) -> dict[str, Any]:
  out: dict[str, Any] = {
    "id": row.id,
    "status": row.status,
  }
  if row.tracking_number:
    out["tracking_number"] = row.tracking_number
  if row.tracking_url:
    out["tracking_url"] = row.tracking_url
  if row.carrier:
    out["carrier"] = row.carrier
  if row.shipped_at:
    out["shipped_at"] = iso_z(row.shipped_at)
  if row.estimated_delivery_at:
    out["estimated_delivery_at"] = iso_z(row.estimated_delivery_at)
  return out


def serialize_order(row: GrinGiftOrder) -> dict[str, Any]:
  customer: dict[str, Any] = {"email": row.customer_email or ""}
  if row.customer_first_name:
    customer["first_name"] = row.customer_first_name
  if row.customer_last_name:
    customer["last_name"] = row.customer_last_name
  shipping = row.shipping_address if isinstance(row.shipping_address, dict) else {}
  out: dict[str, Any] = {
    "id": row.id,
    "order_number": row.order_number,
    "total_price": int(row.total_price or 0),
    "currency": (row.currency or "USD").upper()[:3],
    "financial_status": row.financial_status,
    "fulfillment_status": row.fulfillment_status,
    "line_items": row.line_items if isinstance(row.line_items, list) else [],
    "customer": customer,
    "shipping_address": shipping,
    "created_at": iso_z(row.created_at),
    "updated_at": iso_z(row.updated_at),
  }
  if isinstance(row.discount_codes, list) and row.discount_codes:
    out["discount_codes"] = row.discount_codes
  if isinstance(row.metadata, dict) and row.metadata:
    out["metadata"] = row.metadata
  return out


def body_fingerprint(payload: dict[str, Any]) -> str:
  return json.dumps(payload, sort_keys=True, separators=(",", ":"), default=str)
