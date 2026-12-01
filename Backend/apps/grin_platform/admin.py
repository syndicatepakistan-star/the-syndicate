from django.contrib import admin

from .models import GrinDiscount, GrinFulfillment, GrinGiftOrder


@admin.register(GrinDiscount)
class GrinDiscountAdmin(admin.ModelAdmin):
  list_display = ("code", "status", "discount_type", "discount_value", "usage_count", "created_at")
  list_filter = ("status", "discount_type")
  search_fields = ("id", "code", "title", "stripe_promotion_code_id")
  readonly_fields = ("id", "created_at", "updated_at", "raw_request")


class GrinFulfillmentInline(admin.TabularInline):
  model = GrinFulfillment
  extra = 0
  readonly_fields = ("id", "created_at", "updated_at")


@admin.register(GrinGiftOrder)
class GrinGiftOrderAdmin(admin.ModelAdmin):
  list_display = (
    "order_number",
    "customer_email",
    "total_price",
    "currency",
    "financial_status",
    "fulfillment_status",
    "created_at",
  )
  list_filter = ("financial_status", "fulfillment_status")
  search_fields = ("id", "order_number", "customer_email", "source_identifier")
  readonly_fields = ("id", "created_at", "updated_at", "grant_result", "line_items", "metadata")
  inlines = [GrinFulfillmentInline]
