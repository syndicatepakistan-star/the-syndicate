"""Vault pack + individual course plan slugs for Stripe billing (sync indices with frontend vaultPackCatalog.ts)."""

from __future__ import annotations

import re

from accounts.trading_vault_catalog import (
    TRADING_MODULE_SLUGS,
    TRADING_MODULE_TITLES,
    trading_parent_module_for_slug,
    trading_submodule_titles_for_catalog,
)

AGENTIC_AI_COURSE_TITLES: tuple[str, ...] = (
  "N8N Blog Writing Agent",
  "N8N Whatsapp Agent",
  "Hidden Claude Code Skills",
  "$50k+ App Ideas",
  "Claude and N8N Comparison",
  "Claude Memory Change",
  "Claude Cowork Automations",
  "N8N Web Scraping",
  "Google Credentials Setup",
  "Antigravity Complete Course",
  "37 N8N Tips",
  "Claude Code Advanced Course",
  "Build and Sell with Claude",
  "Claude Website Hacks",
  "Fixing Claude Context",
  "27 Claude Tips",
  "Automated Facless Shorts",
  "Claude Marketing",
  "Build a Rag Agent",
  "Youtube Automations",
  "N8N Blogging Automation",
  "N8N MCP Servers",
  "Gmail Automation",
  "N8N Alternatives",
  "Vibe Coding Masterclass",
  "Agentic Workflow for Businesses",
)

AI_CONTENT_COURSE_TITLES: tuple[str, ...] = (
  "Guide to Faceless Youtube",
  "Understanding Youtube Policy",
  "Step by Step Youtube Automation",
  "Faceless Youtube Content",
  "Viral AI Movie Videos",
  "High RPM Finance Videos",
  "Viral 3D Animated Videos",
  "Create AI Influencer",
  "Viral AI Documentary Videos",
  "Viral Philosophy Videos",
  "Viral Prehistoric Videos",
  "Viral AI 3D Documentary Videos",
  "Viral Geography Videos",
  "Viral Physics Videos",
  "How to go Viral",
  "50 Faceless Niches",
  "Creating Bulk Shorts",
  "The Youtube Algorithm",
  "Banned Youtube Niches",
  "AI Youtube Scripts",
  "Faceless Finance Content",
  "New Shorts Niche",
  "AI Motion Graphics",
  "Viral Stickman Videos",
  "AI Workflow for Youtube",
  "Viral 3D FERN Videos",
  "Viral Life Advice Videos",
  "Viral Inspirational Videos",
  "Clone Any Content",
)

TRADING_COURSE_SLUGS_TITLES: dict[str, str] = {
    **TRADING_MODULE_TITLES,
    **trading_submodule_titles_for_catalog(),
}

_VAULT_COURSE_SLUG_RE = re.compile(r"^(agentic_ai_c|ai_content_c)(\d{2})$")

_INDEXED_PACK_BY_COURSE_PREFIX: dict[str, tuple[str, tuple[str, ...]]] = {
  "agentic_ai_c": ("agentic_ai", AGENTIC_AI_COURSE_TITLES),
  "ai_content_c": ("ai_content_automation", AI_CONTENT_COURSE_TITLES),
}


def _indexed_course_titles(prefix: str, titles: tuple[str, ...]) -> dict[str, str]:
  out: dict[str, str] = {}
  for i, title in enumerate(titles, start=1):
    out[f"{prefix}_c{i:02d}"] = title
  return out


VAULT_COURSE_TITLES: dict[str, str] = {
  **_indexed_course_titles("agentic_ai", AGENTIC_AI_COURSE_TITLES),
  **_indexed_course_titles("ai_content", AI_CONTENT_COURSE_TITLES),
  **TRADING_COURSE_SLUGS_TITLES,
}

VAULT_PACK_SLUGS = frozenset({"agentic_ai", "ai_content_automation", "trading_technical_analysis"})

VAULT_PACK_DISPLAY_TITLES: dict[str, str] = {
    "agentic_ai": "Agentic AI",
    "ai_content_automation": "AI Content Automation",
    "trading_technical_analysis": "Trading Advanced Technical Analysis",
}


def vault_pack_for_module_slug(plan: str) -> str | None:
  """Parent pack slug for a vault module slug, or the pack slug itself."""
  plan = (plan or "").strip().lower()
  if plan in VAULT_PACK_SLUGS:
    return plan
  parent = trading_parent_module_for_slug(plan)
  if parent:
    return "trading_technical_analysis"
  if plan in TRADING_MODULE_SLUGS or plan in TRADING_COURSE_SLUGS_TITLES:
    return "trading_technical_analysis"
  m = _VAULT_COURSE_SLUG_RE.match(plan)
  if not m:
    return None
  pack_entry = _INDEXED_PACK_BY_COURSE_PREFIX.get(m.group(1))
  if pack_entry:
    return pack_entry[0]
  return None


def is_vault_course_plan_slug(plan: str) -> bool:
  plan = (plan or "").strip().lower()
  if plan in VAULT_COURSE_TITLES:
    return True
  return _VAULT_COURSE_SLUG_RE.match(plan) is not None


def vault_parent_module_for_slug(plan: str) -> str | None:
  """Trading submodule → parent module slug (e.g. trading_secrets_01 → trading_master_secrets)."""
  return trading_parent_module_for_slug(plan)


def vault_course_product_title(plan: str) -> str | None:
  plan = (plan or "").strip().lower()
  title = VAULT_COURSE_TITLES.get(plan)
  if title:
    return f"{title} — lifetime access"
  m = _VAULT_COURSE_SLUG_RE.match(plan)
  if not m:
    return None
  prefix_key, num = m.group(1), int(m.group(2))
  pack_entry = _INDEXED_PACK_BY_COURSE_PREFIX.get(prefix_key)
  if pack_entry:
    titles = pack_entry[1]
    if 1 <= num <= len(titles):
      return f"{titles[num - 1]} — lifetime access"
  return None


def vault_course_billing_title(plan: str) -> str | None:
  plan = (plan or "").strip().lower()
  if plan in VAULT_COURSE_TITLES:
    return VAULT_COURSE_TITLES[plan]
  m = _VAULT_COURSE_SLUG_RE.match(plan)
  if not m:
    return None
  prefix_key, num = m.group(1), int(m.group(2))
  pack_entry = _INDEXED_PACK_BY_COURSE_PREFIX.get(prefix_key)
  if pack_entry:
    titles = pack_entry[1]
    if 1 <= num <= len(titles):
      return titles[num - 1]
  return None
