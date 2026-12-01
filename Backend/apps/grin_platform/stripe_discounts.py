"""Optional Stripe coupon + promotion code sync for GRIN discounts."""

from __future__ import annotations

import logging
from decimal import Decimal
from typing import Any

from django.conf import settings

logger = logging.getLogger(__name__)


def sync_discount_to_stripe(
  *,
  code: str,
  discount_type: str,
  discount_value: Decimal,
  title: str = "",
  usage_limit: int | None = None,
  once_per_customer: bool = False,
  ends_at_unix: int | None = None,
) -> dict[str, str]:
  """
  Create a Stripe Coupon + PromotionCode when STRIPE_SECRET_KEY is set.
  Returns {coupon_id, promotion_code_id} or {} on skip/failure.
  """
  secret = (getattr(settings, "STRIPE_SECRET_KEY", "") or "").strip()
  if not secret:
    return {}
  if discount_type == "free_shipping":
    return {}

  try:
    import stripe
  except ImportError:
    return {}

  stripe.api_key = secret
  currency = (getattr(settings, "DEFAULT_CURRENCY", "usd") or "usd").lower()
  name = (title or code or "GRIN discount").strip()[:40]

  coupon_params: dict[str, Any] = {
    "name": name,
    "duration": "once" if once_per_customer or usage_limit == 1 else "forever",
    "metadata": {"source": "grin_platform", "code": code},
  }
  if discount_type == "percentage":
    coupon_params["percent_off"] = float(discount_value)
  elif discount_type == "fixed_amount":
    # Align with product prices / minimum_purchase_amount: minor currency units.
    coupon_params["amount_off"] = max(1, int(round(float(discount_value))))
    coupon_params["currency"] = currency
  else:
    return {}

  if ends_at_unix and ends_at_unix > 0:
    coupon_params["redeem_by"] = int(ends_at_unix)

  try:
    coupon = stripe.Coupon.create(**coupon_params)
    promo_params: dict[str, Any] = {
      "coupon": coupon.id,
      "code": code,
      "metadata": {"source": "grin_platform"},
    }
    if usage_limit is not None and usage_limit > 0:
      promo_params["max_redemptions"] = int(usage_limit)
    promo = stripe.PromotionCode.create(**promo_params)
    return {
      "coupon_id": str(coupon.id),
      "promotion_code_id": str(promo.id),
    }
  except Exception:
    logger.exception("Failed to sync GRIN discount %s to Stripe", code)
    return {}


def deactivate_stripe_promotion(promotion_code_id: str) -> None:
  pid = (promotion_code_id or "").strip()
  if not pid:
    return
  secret = (getattr(settings, "STRIPE_SECRET_KEY", "") or "").strip()
  if not secret:
    return
  try:
    import stripe

    stripe.api_key = secret
    stripe.PromotionCode.modify(pid, active=False)
  except Exception:
    logger.exception("Failed to deactivate Stripe promotion %s", pid)
