import type { CheckoutOfferKey, PlanOfferAccent, PlanOfferDef, VaultPackKey } from "@/components/programs/planOfferCatalog";
import { resolveVaultModuleDetail, resolveVaultModuleTeaser } from "@/components/programs/vaultModuleCopy";
import { TRADING_PACK_DESCRIPTION } from "@/components/programs/tradingVaultCopy";
import {
  comparePriceForUnit,
  VAULT_MODULE_UNIT_USD,
} from "@/lib/packPricing";
import { tempTestPrice } from "@/lib/tempTestPricing";
import {
  allTradingSubmoduleOffers,
  isTradingModuleSlug,
  tradingSubmoduleOfferBySlug,
  tradingSubmoduleOffersForModule,
  type TradingModuleSlug,
} from "@/components/programs/tradingVaultCatalog";
import { VAULT_SUB_COURSE_NEON_ACCENTS } from "@/components/programs/vaultSubCourseNeonAccents";

/** Agentic AI + AI Content Automation modules use flat VAULT_MODULE_UNIT_USD ($14). */
export { VAULT_SUB_COURSE_NEON_ACCENTS };

const PACKS_BASE = "/assets/programs/packs courses";

type VaultCourseRow = {
  title: string;
  image: string;
  slug: CheckoutOfferKey;
  unitPrice: number;
  comparePrice: number;
};

/**
 * Plain path (spaces allowed). Do NOT pre-encode or append ?v= —
 * `nextOptimizedImageUrl` encodes once for `/_next/image`; query strings cause HTTP 400.
 */
function packThumb(folder: string, filename: string): string {
  return `${PACKS_BASE}/${folder}/${filename}`;
}

function slugIndex(prefix: string, index: number): CheckoutOfferKey {
  return `${prefix}_c${String(index).padStart(2, "0")}` as CheckoutOfferKey;
}

function toOffer(
  row: VaultCourseRow,
  accent: PlanOfferAccent,
  packPlan: VaultPackKey
): PlanOfferDef {
  const price =
    Number.isInteger(row.unitPrice) ? String(row.unitPrice) : row.unitPrice.toFixed(2);
  const displayPrice =
    Number.isInteger(row.unitPrice) ? `$${row.unitPrice}` : `$${row.unitPrice.toFixed(2)}`;
  const teaser = resolveVaultModuleTeaser(row.title, packPlan, row.slug);
  const isTradingModule =
    packPlan === "trading_technical_analysis" && isTradingModuleSlug(row.slug);
  return {
    plan: row.slug,
    title: row.title,
    imageSrc: row.image,
    teaser,
    displayPrice,
    comparePrice: `$${row.comparePrice}`,
    billingLabel: "/lifetime",
    checkoutAmount: price,
    billing: "monthly",
    openLabel: isTradingModule ? "Buy Sub Pack" : "Unlock",
    ...(isTradingModule ? { detailsLabel: "View All Videos" } : {}),
    accent,
    detailTitle: row.title.toUpperCase().slice(0, 80),
    detailDescription: resolveVaultModuleDetail(row.title, packPlan, row.slug),
    detailFeatures: [row.title, "Lifetime access for this module", "Dashboard billing record after checkout"],
    grantsEntitlement: false,
    vaultPackPlan: packPlan,
  };
}

function mapVaultCourses(rows: VaultCourseRow[], packPlan: VaultPackKey): PlanOfferDef[] {
  return rows.map((row, index) =>
    toOffer(row, VAULT_SUB_COURSE_NEON_ACCENTS[index % VAULT_SUB_COURSE_NEON_ACCENTS.length], packPlan)
  );
}

const AGENTIC_ROWS: VaultCourseRow[] = [
  ["N8N Blog Writing Agent", "N8N Blog Writing Agent.jpg"],
  ["N8N Whatsapp Agent", "N8N Whatsapp Agent.jpg"],
  ["Hidden Claude Code Skills", "Hidden Claude Code Skills.jpg"],
  // Filename must stay URL-safe — `$`/`+` make `/_next/image` return 400.
  ["$50k+ App Ideas", "50k-App-Ideas.jpg"],
  ["Claude and N8N Comparison", "Claude and N8N Comparison.jpg"],
  ["Claude Memory Change", "Claude Memory Change.jpg"],
  ["Claude Cowork Automations", "Claude Cowork Automations.jpg"],
  ["N8N Web Scraping", "N8N Web Scraping.jpg"],
  ["Google Credentials Setup", "Google Credentials Setup.jpg"],
  ["Antigravity Complete Course", "Antigravity Complete Course.jpg"],
  ["37 N8N Tips", "37 N8N Tips.jpg"],
  ["Claude Code Advanced Course", "Claude Code Advanced Course.jpg"],
  ["Build and Sell with Claude", "Build and Sell with Claude.jpg"],
  ["Claude Website Hacks", "Claude Website Hacks.jpg"],
  ["Fixing Claude Context", "Fixing Claude Context.jpg"],
  ["27 Claude Tips", "27 Claude Tips.jpg"],
  ["Automated Facless Shorts", "Automated Facless Shorts.jpg"],
  // Hyphenated filename busts CF-cached /_next/image 400s from the old spaced path.
  ["Claude Marketing", "Claude-Marketing.jpg"],
  ["Build a Rag Agent", "Build a Rag Agent.jpg"],
  ["Youtube Automations", "Youtube Automations.jpg"],
  ["N8N Blogging Automation", "N8N Blogging Automation.jpg"],
  ["N8N MCP Servers", "N8N MCP Servers.jpg"],
  ["Gmail Automation", "Gmail Automation.jpg"],
  ["N8N Alternatives", "N8N Alternatives.jpg"],
  ["Vibe Coding Masterclass", "Vibe Coding Masterclass.jpg"],
  ["Agentic Workflow for Businesses", "Agentic Workflow for Businesses.jpg"],
].map(([title, image], i) => ({
  title,
  image: packThumb("agentic ai", image),
  slug: slugIndex("agentic_ai", i + 1),
  unitPrice: VAULT_MODULE_UNIT_USD,
  comparePrice: comparePriceForUnit(VAULT_MODULE_UNIT_USD),
}));

const AI_CONTENT_ROWS: VaultCourseRow[] = [
  ["Guide to Faceless Youtube", "Guide to Faceless Youtube.jpg"],
  ["Understanding Youtube Policy", "Understanding Youtube Policy.jpg"],
  ["Step by Step Youtube Automation", "Step by Step Youtube Automation.jpg"],
  ["Faceless Youtube Content", "Faceless Youtube Content.jpg"],
  ["Viral AI Movie Videos", "Viral AI Movie Videos.jpg"],
  ["High RPM Finance Videos", "High RPM Finance Videos.jpg"],
  ["Viral 3D Animated Videos", "Viral 3D Animated Videos.jpg"],
  ["Create AI Influencer", "Create AI Influencer.jpg"],
  ["Viral AI Documentary Videos", "Viral AI Documentary Videos.jpg"],
  ["Viral Philosophy Videos", "Viral Philosophy Videos.jpg"],
  ["Viral Prehistoric Videos", "Viral Prehistoric Videos.jpg"],
  ["Viral AI 3D Documentary Videos", "Viral AI 3D Documentary Videos.jpg"],
  ["Viral Geography Videos", "Viral Geography Videos.jpg"],
  ["Viral Physics Videos", "Viral Physics Videos.jpg"],
  ["How to go Viral", "How to go Viral.jpg"],
  ["50 Faceless Niches", "50 Faceless Niches.jpg"],
  ["Creating Bulk Shorts", "Creating Bulk Shorts.jpg"],
  ["The Youtube Algorithm", "The Youtube Algorithm.jpg"],
  ["Banned Youtube Niches", "Banned Youtube Niches.jpg"],
  ["AI Youtube Scripts", "AI Youtube Scripts.jpg"],
  ["Faceless Finance Content", "Faceless Finance Content.jpg"],
  ["New Shorts Niche", "New Shorts Niche.jpg"],
  ["AI Motion Graphics", "AI Motion Graphics.jpg"],
  ["Viral Stickman Videos", "Viral Stickman Videos.jpg"],
  ["AI Workflow for Youtube", "AI Workflow for Youtube.jpg"],
  ["Viral 3D FERN Videos", "Viral 3D FERN Videos.jpg"],
  ["Viral Life Advice Videos", "Viral Life Advice Videos.jpg"],
  ["Viral Inspirational Videos", "Viral Inspirational Videos.jpg"],
  ["Clone Any Content", "Clone Any Content.jpg"],
].map(([title, image], i) => {
  const slug = slugIndex("ai_content", i + 1);
  const unitPrice = tempTestPrice(slug, VAULT_MODULE_UNIT_USD);
  return {
    title,
    image: packThumb("ai content automation", image),
    slug,
    unitPrice,
    comparePrice: comparePriceForUnit(unitPrice < 1 ? VAULT_MODULE_UNIT_USD : unitPrice),
  };
});

const TRADING_MODULE_UNIT = 99;
const TRADING_MODULE_COMPARE = 129;

const TRADING_ROWS: VaultCourseRow[] = (
  [
    {
      title: "The Scalpel Protocol: Architecting Wealth on the 1-Minute Chart",
      image: packThumb("trading", "1- min.jpg"),
      slug: "trading_scalpel_protocol" as const,
    },
    {
      title: "Strategies of a Master Trader",
      image: packThumb("trading", "strategies.jpg"),
      slug: "trading_master_strategies" as const,
    },
    {
      title: "Setups of a Master Trader",
      image: packThumb("trading", "setup.jpg"),
      slug: "trading_master_setups" as const,
    },
    {
      title: "Secrets of a Master Trader",
      image: packThumb("trading", "secrets.jpg"),
      slug: "trading_master_secrets" as const,
    },
  ] as const
).map((row) => {
  const unitPrice = tempTestPrice(row.slug, TRADING_MODULE_UNIT);
  return {
    ...row,
    unitPrice,
    comparePrice: unitPrice < 1 ? TRADING_MODULE_COMPARE : TRADING_MODULE_COMPARE,
  };
});

export const VAULT_PACK_COURSES: Record<VaultPackKey, readonly PlanOfferDef[]> = {
  agentic_ai: mapVaultCourses(AGENTIC_ROWS, "agentic_ai"),
  ai_content_automation: mapVaultCourses(AI_CONTENT_ROWS, "ai_content_automation"),
  trading_technical_analysis: mapVaultCourses(TRADING_ROWS, "trading_technical_analysis"),
};

export const VAULT_PACK_MODAL_COPY: Record<
  VaultPackKey,
  { title: string; subtitle: string; borderClass: string; labelClass: string; closeBtnClass: string }
> = {
  agentic_ai: {
    title: "Agentic AI",
    subtitle:
      "This is not a course drop — it is an autonomous systems vault. Unlock the full protocol stack for $150 or deploy individual modules à la carte at $14 each. Every purchase records to your command dashboard; curriculum activates as the vault deploys.",
    borderClass: "border-fuchsia-400/45 shadow-[0_0_56px_rgba(236,72,153,0.35)]",
    labelClass: "text-fuchsia-300/85",
    closeBtnClass: "border-fuchsia-400/35 text-fuchsia-100 hover:border-fuchsia-300/60",
  },
  ai_content_automation: {
    title: "AI Content Automation",
    subtitle:
      "Content without a machine behind it is manual labour — this vault wires faceless YouTube, Shorts, documentaries, and finance niches into AI pipelines that scale. Full pack $150 or modules à la carte at $14 each. One checkout. Controlled entitlement under your Syndicate identity.",
    borderClass: "border-emerald-400/45 shadow-[0_0_56px_rgba(52,211,153,0.35)]",
    labelClass: "text-emerald-300/85",
    closeBtnClass: "border-emerald-400/35 text-emerald-100 hover:border-emerald-300/60",
  },
  trading_technical_analysis: {
    title: "Trading Advanced Technical Analysis",
    subtitle: TRADING_PACK_DESCRIPTION,
    borderClass: "border-violet-400/45 shadow-[0_0_56px_rgba(168,85,247,0.35)]",
    labelClass: "text-violet-300/85",
    closeBtnClass: "border-violet-400/35 text-violet-100 hover:border-violet-300/60",
  },
};

export function vaultCoursesForPack(pack: VaultPackKey): readonly PlanOfferDef[] {
  return VAULT_PACK_COURSES[pack] ?? [];
}

/** Grouped rows for vault detail modal — trading pack expands every lesson inline. */
export type VaultPackDisplayGroup = {
  parent?: PlanOfferDef;
  offers: readonly PlanOfferDef[];
};

export function vaultDisplayGroupsForPack(pack: VaultPackKey): readonly VaultPackDisplayGroup[] {
  const parents = vaultCoursesForPack(pack);
  if (pack !== "trading_technical_analysis") {
    return parents.map((offer) => ({ offers: [offer] as const }));
  }
  return parents.map((parent) => {
    const moduleSlug = parent.plan as TradingModuleSlug;
    const lessons = isTradingModuleSlug(moduleSlug)
      ? tradingSubmoduleOffersForModule(moduleSlug)
      : [];
    return { parent, offers: lessons };
  });
}

/** Total purchasable rows shown in the vault detail modal (modules + nested lessons). */
export function vaultPackDisplayOfferCount(pack: VaultPackKey): number {
  return vaultDisplayGroupsForPack(pack).reduce((sum, group) => sum + group.offers.length, 0);
}

export function isVaultPackKey(plan: string): plan is VaultPackKey {
  return plan === "agentic_ai" || plan === "ai_content_automation" || plan === "trading_technical_analysis";
}

/** Parent mid-ticket pack for a vault module / lesson slug (mirrors backend vault_plan_catalog). */
export function vaultPackForPlanSlug(plan: string): VaultPackKey | null {
  const p = (plan || "").trim().toLowerCase();
  if (!p) return null;
  if (isVaultPackKey(p)) return p;
  if (/^agentic_ai_c\d{2}$/.test(p)) return "agentic_ai";
  if (/^ai_content_c\d{2}$/.test(p)) return "ai_content_automation";
  if (
    p.startsWith("trading_") ||
    p === "trading_scalpel_protocol" ||
    p === "trading_master_strategies" ||
    p === "trading_master_setups" ||
    p === "trading_master_secrets"
  ) {
    return "trading_technical_analysis";
  }
  return null;
}

export function vaultCourseBySlug(slug: CheckoutOfferKey): PlanOfferDef | undefined {
  const submodule = tradingSubmoduleOfferBySlug(slug);
  if (submodule) return submodule;
  for (const pack of Object.keys(VAULT_PACK_COURSES) as VaultPackKey[]) {
    const hit = VAULT_PACK_COURSES[pack].find((c) => c.plan === slug);
    if (hit) return hit;
  }
  return undefined;
}

function normalizeVaultCourseTitle(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Resolve vault pack module thumbnail when API id/slug differs (e.g. Knight program picker). */
export function vaultCourseByTitle(title: string): PlanOfferDef | undefined {
  const target = normalizeVaultCourseTitle(title);
  if (!target) return undefined;
  for (const pack of Object.keys(VAULT_PACK_COURSES) as VaultPackKey[]) {
    for (const course of VAULT_PACK_COURSES[pack]) {
      const courseNorm = normalizeVaultCourseTitle(course.title);
      if (courseNorm === target || courseNorm.includes(target) || target.includes(courseNorm)) {
        return course;
      }
    }
  }
  for (const offer of allTradingSubmoduleOffers()) {
    const offerNorm = normalizeVaultCourseTitle(offer.title);
    if (offerNorm === target || offerNorm.includes(target) || target.includes(offerNorm)) {
      return offer;
    }
  }
  return undefined;
}

export function isVaultCourseSlug(value: string): boolean {
  const v = value.trim();
  if (/^agentic_ai_c\d{2}$/.test(v) || /^ai_content_c\d{2}$/.test(v)) return true;
  if (/^trading_(secrets|setups|strategies|scalpel)_\d{2}$/.test(v)) return true;
  return (
    v === "trading_scalpel_protocol" ||
    v === "trading_master_strategies" ||
    v === "trading_master_setups" ||
    v === "trading_master_secrets"
  );
}

/** Sum of à la carte module prices for a pack (trading: modules only, not every lesson). */
export function vaultPackAlaCarteTotal(pack: VaultPackKey): number {
  if (pack === "trading_technical_analysis") {
    return vaultCoursesForPack(pack).reduce((sum, c) => sum + Number(c.checkoutAmount), 0);
  }
  return vaultCoursesForPack(pack).reduce((sum, c) => sum + Number(c.checkoutAmount), 0);
}

/** All purchasable lesson rows inside trading modules (for admin / search). */
export function tradingLessonOfferCount(): number {
  return allTradingSubmoduleOffers().length;
}
