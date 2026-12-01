"""Virtual product catalog exposed to GRIN (maps Syndicate plans/playlists)."""

from __future__ import annotations

import re
from decimal import Decimal
from typing import Any

from django.conf import settings

from accounts.level1_category_packs import LEVEL1_CATEGORY_PACK_SLUGS, LEVEL1_CATEGORY_PACK_TITLES
from accounts.vault_plan_catalog import (
  VAULT_COURSE_TITLES,
  VAULT_PACK_DISPLAY_TITLES,
  VAULT_PACK_SLUGS,
)
from apps.video_streaming.models import StreamPlaylist


def _handle(slug: str) -> str:
  h = re.sub(r"[^a-z0-9-]+", "-", (slug or "").strip().lower().replace("_", "-"))
  h = re.sub(r"-+", "-", h).strip("-")
  return h or "item"


def _money_minor(amount: Decimal | float | int | str | None) -> int:
  try:
    return max(0, int(round(float(amount) * 100)))
  except (TypeError, ValueError):
    return 0


def _frontend_base() -> str:
  return (getattr(settings, "FRONTEND_BASE_URL", "") or "https://the-syndicate.com").rstrip("/")


def _product(
  *,
  product_id: str,
  title: str,
  handle: str,
  price_minor: int,
  currency: str = "USD",
  description: str = "",
  url_path: str = "/programs",
  status: str = "active",
) -> dict[str, Any]:
  variant_id = f"var_{handle}_default"
  return {
    "id": product_id,
    "title": title,
    "handle": handle,
    "status": status,
    "price": int(price_minor),
    "currency": (currency or "USD").upper()[:3],
    "description": description or title,
    "url": f"{_frontend_base()}{url_path}",
    "variants": [
      {
        "id": variant_id,
        "title": "Default",
        "price": int(price_minor),
        "sku": handle.upper()[:64],
        "available": True,
        "inventory_quantity": 999999,
      }
    ],
  }


def build_products() -> list[dict[str, Any]]:
  currency = (getattr(settings, "DEFAULT_CURRENCY", "usd") or "usd").upper()
  bundle_price = int(getattr(settings, "CHECKOUT_AMOUNT_PENCE", 33300) or 33300)
  products: list[dict[str, Any]] = [
    _product(
      product_id="prod_bundle",
      title="Money Mastery Bundle",
      handle="money-mastery-bundle",
      price_minor=bundle_price,
      currency=currency,
      description="Lifetime Money Mastery vault unlock",
      url_path="/programs?slug=money-mastery",
    ),
    _product(
      product_id="prod_king",
      title="The Knight",
      handle="the-knight",
      price_minor=9900,
      currency=currency,
      description="The Knight membership",
      url_path="/membership",
    ),
  ]

  for slug in sorted(VAULT_PACK_SLUGS):
    handle = _handle(slug)
    products.append(
      _product(
        product_id=f"prod_{handle}",
        title=VAULT_PACK_DISPLAY_TITLES.get(slug, slug),
        handle=handle,
        price_minor=15000,
        currency=currency,
        url_path=f"/programs?slug={slug.replace('_', '-')}",
      )
    )

  for slug in sorted(LEVEL1_CATEGORY_PACK_SLUGS):
    handle = _handle(slug)
    products.append(
      _product(
        product_id=f"prod_{handle}",
        title=LEVEL1_CATEGORY_PACK_TITLES.get(slug, slug),
        handle=handle,
        price_minor=4900,
        currency=currency,
      )
    )

  for slug, title in sorted(VAULT_COURSE_TITLES.items()):
    handle = _handle(slug)
    products.append(
      _product(
        product_id=f"prod_{handle}",
        title=title,
        handle=handle,
        price_minor=1400,
        currency=currency,
      )
    )

  try:
    playlists = list(StreamPlaylist.objects.filter(is_published=True).order_by("id"))
  except Exception:
    playlists = []
  for pl in playlists:
    products.append(
      _product(
        product_id=f"prod_playlist_{pl.id}",
        title=pl.title,
        handle=f"playlist-{pl.id}",
        price_minor=_money_minor(pl.price),
        currency=currency,
        description=pl.title,
        url_path=f"/programs?playlist_id={pl.id}",
      )
    )

  # De-dupe by id (last wins)
  by_id: dict[str, dict[str, Any]] = {}
  for row in products:
    by_id[row["id"]] = row
  return list(by_id.values())


def get_product(product_id: str) -> dict[str, Any] | None:
  pid = (product_id or "").strip()
  if not pid:
    return None
  for row in build_products():
    if row["id"] == pid:
      return row
  return None


def find_product_by_variant(variant_id: str) -> dict[str, Any] | None:
  vid = (variant_id or "").strip()
  if not vid:
    return None
  for row in build_products():
    for var in row.get("variants") or []:
      if str(var.get("id")) == vid:
        return row
  return None


def plan_slug_from_product(product: dict[str, Any]) -> str | None:
  """Map GRIN product back to Syndicate plan slug for digital grants."""
  pid = str(product.get("id") or "")
  handle = str(product.get("handle") or "")
  if pid == "prod_bundle" or handle == "money-mastery-bundle":
    return "bundle"
  if pid == "prod_king" or handle == "the-knight":
    return "king"
  if pid.startswith("prod_playlist_"):
    return None
  # prod_{handle} where handle came from slug
  raw = pid.removeprefix("prod_") if pid.startswith("prod_") else handle
  slug = raw.replace("-", "_")
  if slug in VAULT_PACK_SLUGS or slug in LEVEL1_CATEGORY_PACK_SLUGS or slug in VAULT_COURSE_TITLES:
    return slug
  return slug or None


def playlist_id_from_product(product: dict[str, Any]) -> int | None:
  pid = str(product.get("id") or "")
  if pid.startswith("prod_playlist_"):
    try:
      return int(pid.removeprefix("prod_playlist_"))
    except ValueError:
      return None
  return None


def build_collections() -> list[dict[str, Any]]:
  products = build_products()
  groups = {
    "col_primary": ("Primary offers", "primary"),
    "col_vault_packs": ("Vault packs", "vault-packs"),
    "col_courses": ("Courses", "courses"),
    "col_playlists": ("Playlists", "playlists"),
  }
  out = []
  for cid, (title, handle) in groups.items():
    if cid == "col_primary":
      count = sum(1 for p in products if p["id"] in ("prod_bundle", "prod_king"))
    elif cid == "col_vault_packs":
      count = sum(1 for p in products if p["id"].startswith("prod_") and p["handle"] in {_handle(s) for s in VAULT_PACK_SLUGS})
    elif cid == "col_playlists":
      count = sum(1 for p in products if p["id"].startswith("prod_playlist_"))
    else:
      count = sum(1 for p in products if p["id"].startswith("prod_") and not p["id"].startswith("prod_playlist_") and p["id"] not in ("prod_bundle", "prod_king"))
    out.append(
      {
        "id": cid,
        "title": title,
        "handle": handle,
        "products_count": count,
      }
    )
  return out


def products_for_collection(collection_id: str) -> list[dict[str, Any]]:
  cid = (collection_id or "").strip()
  products = build_products()
  if cid == "col_primary":
    return [p for p in products if p["id"] in ("prod_bundle", "prod_king")]
  if cid == "col_vault_packs":
    handles = {_handle(s) for s in VAULT_PACK_SLUGS}
    return [p for p in products if p["handle"] in handles]
  if cid == "col_playlists":
    return [p for p in products if p["id"].startswith("prod_playlist_")]
  if cid == "col_courses":
    return [
      p
      for p in products
      if p["id"].startswith("prod_")
      and not p["id"].startswith("prod_playlist_")
      and p["id"] not in ("prod_bundle", "prod_king")
      and p["handle"] not in {_handle(s) for s in VAULT_PACK_SLUGS}
    ]
  return []
