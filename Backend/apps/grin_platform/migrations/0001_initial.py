# Generated manually for grin_platform

from django.db import migrations, models
import django.db.models.deletion
import apps.grin_platform.models


class Migration(migrations.Migration):

    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="GrinDiscount",
            fields=[
                (
                    "id",
                    models.CharField(
                        default=apps.grin_platform.models._new_disc_id,
                        editable=False,
                        max_length=64,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("code", models.CharField(db_index=True, max_length=64, unique=True)),
                ("title", models.CharField(blank=True, default="", max_length=255)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("active", "Active"),
                            ("expired", "Expired"),
                            ("inactive", "Inactive"),
                        ],
                        db_index=True,
                        default="active",
                        max_length=16,
                    ),
                ),
                (
                    "discount_type",
                    models.CharField(
                        choices=[
                            ("percentage", "Percentage"),
                            ("fixed_amount", "Fixed amount"),
                            ("free_shipping", "Free shipping"),
                        ],
                        max_length=32,
                    ),
                ),
                ("discount_value", models.DecimalField(decimal_places=2, max_digits=12)),
                ("starts_at", models.DateTimeField(blank=True, null=True)),
                ("ends_at", models.DateTimeField(blank=True, null=True)),
                ("usage_limit", models.PositiveIntegerField(blank=True, null=True)),
                ("usage_count", models.PositiveIntegerField(default=0)),
                ("once_per_customer", models.BooleanField(default=False)),
                ("minimum_purchase_amount", models.PositiveIntegerField(blank=True, null=True)),
                ("stripe_coupon_id", models.CharField(blank=True, default="", max_length=128)),
                (
                    "stripe_promotion_code_id",
                    models.CharField(blank=True, default="", max_length=128),
                ),
                ("idempotency_key", models.CharField(blank=True, db_index=True, default="", max_length=255)),
                ("raw_request", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "ordering": ["-created_at"],
            },
        ),
        migrations.CreateModel(
            name="GrinGiftOrder",
            fields=[
                (
                    "id",
                    models.CharField(
                        default=apps.grin_platform.models._new_ord_id,
                        editable=False,
                        max_length=64,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("order_number", models.CharField(db_index=True, max_length=32, unique=True)),
                ("source_identifier", models.CharField(db_index=True, max_length=255, unique=True)),
                ("total_price", models.PositiveIntegerField(default=0)),
                ("currency", models.CharField(default="USD", max_length=3)),
                (
                    "financial_status",
                    models.CharField(
                        choices=[
                            ("pending", "Pending"),
                            ("paid", "Paid"),
                            ("refunded", "Refunded"),
                            ("cancelled", "Cancelled"),
                        ],
                        default="paid",
                        max_length=16,
                    ),
                ),
                (
                    "fulfillment_status",
                    models.CharField(
                        choices=[
                            ("pending", "Pending"),
                            ("partially_fulfilled", "Partially fulfilled"),
                            ("fulfilled", "Fulfilled"),
                        ],
                        default="pending",
                        max_length=32,
                    ),
                ),
                ("customer_email", models.EmailField(blank=True, default="", max_length=254)),
                ("customer_first_name", models.CharField(blank=True, default="", max_length=120)),
                ("customer_last_name", models.CharField(blank=True, default="", max_length=120)),
                ("shipping_address", models.JSONField(blank=True, default=dict)),
                ("line_items", models.JSONField(blank=True, default=list)),
                ("discount_codes", models.JSONField(blank=True, default=list)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("grant_result", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "ordering": ["-created_at"],
            },
        ),
        migrations.CreateModel(
            name="GrinFulfillment",
            fields=[
                (
                    "id",
                    models.CharField(
                        default=apps.grin_platform.models._new_ful_id,
                        editable=False,
                        max_length=64,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("tracking_number", models.CharField(blank=True, default="", max_length=128)),
                ("tracking_url", models.URLField(blank=True, default="")),
                ("carrier", models.CharField(blank=True, default="", max_length=64)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("pending", "Pending"),
                            ("in_transit", "In transit"),
                            ("delivered", "Delivered"),
                            ("returned", "Returned"),
                            ("failure", "Failure"),
                        ],
                        default="pending",
                        max_length=32,
                    ),
                ),
                ("shipped_at", models.DateTimeField(blank=True, null=True)),
                ("estimated_delivery_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "order",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="fulfillments",
                        to="grin_platform.gringiftorder",
                    ),
                ),
            ],
            options={
                "ordering": ["-created_at"],
            },
        ),
    ]
