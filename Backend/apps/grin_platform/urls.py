from django.urls import path

from . import views

urlpatterns = [
  path("products", views.ProductsListView.as_view(), name="grin-products-list"),
  path("products/", views.ProductsListView.as_view()),
  path("products/<str:product_id>", views.ProductDetailView.as_view(), name="grin-product-detail"),
  path("products/<str:product_id>/", views.ProductDetailView.as_view()),
  path("collections", views.CollectionsListView.as_view(), name="grin-collections-list"),
  path("collections/", views.CollectionsListView.as_view()),
  path(
    "collections/<str:collection_id>/products",
    views.CollectionProductsView.as_view(),
    name="grin-collection-products",
  ),
  path("collections/<str:collection_id>/products/", views.CollectionProductsView.as_view()),
  path("discounts", views.DiscountsView.as_view(), name="grin-discounts"),
  path("discounts/", views.DiscountsView.as_view()),
  path("discounts/<str:discount_id>", views.DiscountDetailView.as_view(), name="grin-discount-detail"),
  path("discounts/<str:discount_id>/", views.DiscountDetailView.as_view()),
  path("orders", views.OrdersView.as_view(), name="grin-orders"),
  path("orders/", views.OrdersView.as_view()),
  path("orders/<str:order_id>", views.OrderDetailView.as_view(), name="grin-order-detail"),
  path("orders/<str:order_id>/", views.OrderDetailView.as_view()),
  path(
    "orders/<str:order_id>/fulfillments",
    views.OrderFulfillmentsView.as_view(),
    name="grin-order-fulfillments",
  ),
  path("orders/<str:order_id>/fulfillments/", views.OrderFulfillmentsView.as_view()),
]
