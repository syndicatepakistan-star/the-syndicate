from __future__ import annotations

import secrets

from django.db import models
from django.utils import timezone


def _new_disc_id() -> str:
  return f"disc_{secrets.token_hex(12)}"


def _new_ord_id() -> str:
  return f"ord_{secrets.token_hex(12)}"


def _new_ful_id() -> str:
  return f"ful_{secrets.token_hex(12)}"


def _new_line_id() -> str:
  return f"line_{secrets.token_hex(12)}"


class GrinDiscount(models.Model):
  class Status(models.TextChoices):
    ACTIVE = "active", "Active"
    EXPIRED = "expired", "Expired"
    INACTIVE = "inactive", "Inactive"

  class DiscountType(models.TextChoices):
    PERCENTAGE = "percentage", "Percentage"
    FIXED_AMOUNT = "fixed_amount", "Fixed amount"
    FREE_SHIPPING = "free_shipping", "Free shipping"

  id = models.CharField(max_length=64, primary_key=True, default=_new_disc_id, editable=False)
  code = models.CharField(max_length=64, unique=True, db_index=True)
  title = models.CharField(max_length=255, blank=True, default="")
  status = models.CharField(max_length=16, choices=Status.choices, default=Status.ACTIVE, db_index=True)
  discount_type = models.CharField(max_length=32, choices=DiscountType.choices)
  discount_value = models.DecimalField(max_digits=12, decimal_places=2)
  starts_at = models.DateTimeField(null=True, blank=True)
  ends_at = models.DateTimeField(null=True, blank=True)
  usage_limit = models.PositiveIntegerField(null=True, blank=True)
  usage_count = models.PositiveIntegerField(default=0)
  once_per_customer = models.BooleanField(default=False)
  minimum_purchase_amount = models.PositiveIntegerField(null=True, blank=True)
  stripe_coupon_id = models.CharField(max_length=128, blank=True, default="")
  stripe_promotion_code_id = models.CharField(max_length=128, blank=True, default="")
  idempotency_key = models.CharField(max_length=255, blank=True, default="", db_index=True)
  raw_request = models.JSONField(default=dict, blank=True)
  created_at = models.DateTimeField(auto_now_add=True)
  updated_at = models.DateTimeField(auto_now=True)

  class Meta:
    ordering = ["-created_at"]

  def __str__(self) -> str:
    return f"{self.code} ({self.status})"

  def compute_status(self) -> str:
    if self.status == self.Status.INACTIVE:
      return self.Status.INACTIVE
    now = timezone.now()
    if self.ends_at and now > self.ends_at:
      return self.Status.EXPIRED
    if self.starts_at and now < self.starts_at:
      return self.Status.INACTIVE
    return self.Status.ACTIVE


class GrinGiftOrder(models.Model):
  class FinancialStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    PAID = "paid", "Paid"
    REFUNDED = "refunded", "Refunded"
    CANCELLED = "cancelled", "Cancelled"

  class FulfillmentStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    PARTIALLY_FULFILLED = "partially_fulfilled", "Partially fulfilled"
    FULFILLED = "fulfilled", "Fulfilled"

  id = models.CharField(max_length=64, primary_key=True, default=_new_ord_id, editable=False)
  order_number = models.CharField(max_length=32, unique=True, db_index=True)
  source_identifier = models.CharField(max_length=255, unique=True, db_index=True)
  total_price = models.PositiveIntegerField(default=0)  # minor units
  currency = models.CharField(max_length=3, default="USD")
  financial_status = models.CharField(
    max_length=16, choices=FinancialStatus.choices, default=FinancialStatus.PAID
  )
  fulfillment_status = models.CharField(
    max_length=32, choices=FulfillmentStatus.choices, default=FulfillmentStatus.PENDING
  )
  customer_email = models.EmailField(blank=True, default="")
  customer_first_name = models.CharField(max_length=120, blank=True, default="")
  customer_last_name = models.CharField(max_length=120, blank=True, default="")
  shipping_address = models.JSONField(default=dict, blank=True)
  line_items = models.JSONField(default=list, blank=True)
  discount_codes = models.JSONField(default=list, blank=True)
  metadata = models.JSONField(default=dict, blank=True)
  grant_result = models.JSONField(default=dict, blank=True)
  created_at = models.DateTimeField(auto_now_add=True)
  updated_at = models.DateTimeField(auto_now=True)

  class Meta:
    ordering = ["-created_at"]

  def __str__(self) -> str:
    return f"{self.order_number} ({self.customer_email})"


class GrinFulfillment(models.Model):
  class Status(models.TextChoices):
    PENDING = "pending", "Pending"
    IN_TRANSIT = "in_transit", "In transit"
    DELIVERED = "delivered", "Delivered"
    RETURNED = "returned", "Returned"
    FAILURE = "failure", "Failure"

  id = models.CharField(max_length=64, primary_key=True, default=_new_ful_id, editable=False)
  order = models.ForeignKey(GrinGiftOrder, on_delete=models.CASCADE, related_name="fulfillments")
  tracking_number = models.CharField(max_length=128, blank=True, default="")
  tracking_url = models.URLField(blank=True, default="")
  carrier = models.CharField(max_length=64, blank=True, default="")
  status = models.CharField(max_length=32, choices=Status.choices, default=Status.PENDING)
  shipped_at = models.DateTimeField(null=True, blank=True)
  estimated_delivery_at = models.DateTimeField(null=True, blank=True)
  created_at = models.DateTimeField(auto_now_add=True)
  updated_at = models.DateTimeField(auto_now=True)

  class Meta:
    ordering = ["-created_at"]

  def __str__(self) -> str:
    return f"{self.id} → {self.order_id}"
