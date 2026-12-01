"""
Outbound GRIN custom-platform webhooks (brand → GRIN).

POST https://evt.grin.ai/v1/webhooks/orders
Headers:
  x-grin-store-id
  x-grin-event
  x-grin-event-id
  x-grin-signature: sha256=<hex HMAC-SHA256 of raw body>
"""

from __future__ import annotations

import hashlib
import hmac
import json
import logging
import uuid
from datetime import datetime, timezone
from typing import Any

import requests
from django.conf import settings

logger = logging.getLogger(__name__)

DEFAULT_GRIN_WEBHOOK_URL = "https://evt.grin.ai/v1/webhooks/orders"


def grin_configured() -> bool:
  store_id = (getattr(settings, "GRIN_STORE_ID", "") or "").strip()
  secret = (getattr(settings, "GRIN_WEBHOOK_SECRET", "") or "").strip()
  return bool(store_id and secret)


def _webhook_url() -> str:
  return (getattr(settings, "GRIN_WEBHOOK_URL", "") or "").strip() or DEFAULT_GRIN_WEBHOOK_URL


def _store_id() -> str:
  return (getattr(settings, "GRIN_STORE_ID", "") or "").strip()


def _iso_timestamp() -> str:
  return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _envelope(event: str, data: dict[str, Any] | None = None) -> dict[str, Any]:
  """GRIN webhook envelope: event + store_id + ISO timestamp + data."""
  return {
    "event": event,
    "store_id": _store_id(),
    "timestamp": _iso_timestamp(),
    "data": data if data is not None else {},
  }


def _sign_body(raw_body: bytes, secret: str) -> str:
  digest = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
  return f"sha256={digest}"


def post_grin_event(
  *,
  event: str,
  payload: dict[str, Any] | list[Any],
  event_id: str | None = None,
  timeout: float = 12.0,
) -> dict[str, Any]:
  """
  POST a signed event to GRIN. Returns {ok, status_code, body, event_id, error?}.
  """
  if not grin_configured():
    return {"ok": False, "skipped": True, "error": "GRIN not configured"}

  store_id = _store_id()
  secret = (getattr(settings, "GRIN_WEBHOOK_SECRET", "") or "").strip()
  eid = (event_id or "").strip() or str(uuid.uuid4())
  raw = json.dumps(payload, separators=(",", ":"), ensure_ascii=True).encode("utf-8")
  signature = _sign_body(raw, secret)
  headers = {
    "Content-Type": "application/json",
    "x-grin-store-id": store_id,
    "x-grin-event": event,
    "x-grin-event-id": eid,
    "x-grin-signature": signature,
  }
  url = _webhook_url()
  try:
    resp = requests.post(url, data=raw, headers=headers, timeout=timeout)
  except requests.RequestException as exc:
    logger.exception("GRIN webhook request failed event=%s event_id=%s", event, eid)
    return {"ok": False, "event_id": eid, "error": str(exc)}

  text = (resp.text or "")[:800]
  ok = 200 <= resp.status_code < 300
  if not ok:
    logger.warning(
      "GRIN webhook rejected event=%s event_id=%s status=%s body=%s",
      event,
      eid,
      resp.status_code,
      text,
    )
  else:
    logger.info("GRIN webhook ok event=%s event_id=%s status=%s", event, eid, resp.status_code)
  return {
    "ok": ok,
    "status_code": resp.status_code,
    "body": text,
    "event_id": eid,
    "event": event,
  }


def send_grin_ping(*, event_id: str | None = None) -> dict[str, Any]:
  """Signing self-test — envelope with empty data."""
  return post_grin_event(
    event="ping",
    payload=_envelope("ping", {}),
    event_id=event_id or f"ping:{uuid.uuid4()}",
  )


def send_grin_order_paid_tracking(
  *,
  order_id: str,
  total_price: float | str,
  currency: str,
  financial_status: str = "paid",
  email: str | None = None,
  event_id: str | None = None,
) -> dict[str, Any]:
  """
  order.paid — minimum fields GRIN needs to verify a sale.
  order_id must match GrinAffiliate.conversion({ orderId }) from the frontend.
  """
  oid = (order_id or "").strip()
  if not oid:
    return {"ok": False, "error": "missing order_id"}
  try:
    total = float(total_price)
  except (TypeError, ValueError):
    return {"ok": False, "error": "invalid total_price"}
  if total <= 0:
    return {"ok": False, "skipped": True, "error": "non_positive_total"}

  cur = (currency or "USD").strip().upper() or "USD"
  data: dict[str, Any] = {
    "id": oid,
    "total_price": f"{total:.2f}",
    "currency": cur,
    "financial_status": (financial_status or "paid").strip().lower() or "paid",
  }
  em = (email or "").strip()
  if em:
    data["email"] = em

  return post_grin_event(
    event="order.paid",
    payload=_envelope("order.paid", data),
    event_id=event_id or f"order.paid:{oid}",
  )
