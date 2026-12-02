import type { VaultPackKey } from "@/components/programs/planOfferCatalog";
import {
  agenticAiTeaser,
  curatedAgenticAiDescription,
} from "@/data/agenticAiVaultProgramDescriptions";
import {
  aiContentTeaser,
  curatedAiContentDescription,
} from "@/data/aiContentVaultProgramDescriptions";
import {
  curatedTradingVaultDescription,
  resolveTradingModuleDetail,
  resolveTradingModuleTeaser,
  resolveTradingSubmoduleTeaser,
  tradingVaultDescriptionTeaser,
  TRADING_MODULE_DESCRIPTIONS,
  TRADING_PACK_DESCRIPTION,
} from "@/components/programs/tradingVaultCopy";
import { TRADING_SUBMODULES } from "@/components/programs/tradingVaultCatalog";

const PACK_FRAMING: Record<
  VaultPackKey,
  { teaserLead: string; detailLead: string }
> = {
  agentic_ai: {
    teaserLead: "Deploy this autonomous protocol once — your dashboard records ownership.",
    detailLead:
      "This is not passive content — it is an executable agentic system inside the Agentic AI vault.",
  },
  ai_content_automation: {
    teaserLead: "Remove your face from the machine — this module scales output from your command dashboard.",
    detailLead:
      "This is not a watch-and-forget tutorial — it is a content warfare protocol inside the AI Content Automation vault.",
  },
  trading_technical_analysis: {
    teaserLead: "Install this edge at the chart — discipline over noise, execution over emotion.",
    detailLead:
      "This is not retail entertainment — it is a trading protocol inside the Advanced Technical Analysis vault.",
  },
};

/** Card + modal copy keyed by exact vault module title. */
export const VAULT_MODULE_TEASERS: Readonly<Record<string, string>> = {
  // — Agentic AI —
  "N8N Blog Writing Agent":
    "Manual publishing is wage labour disguised as entrepreneurship — wire an n8n blog agent that researches, drafts, and ships SEO content on command.",
  "N8N Whatsapp Agent":
    "Every unanswered message is lost leverage — deploy a WhatsApp agent that responds, qualifies, and converts while you control the strategy.",
  "Hidden Claude Code Skills":
    "Most builders rent their output — unlock the Claude Code skill layer that turns prompts into shippable applications without a dev team.",
  "$50k+ App Ideas":
    "Ideas without validation die in notebooks — run this consensus protocol to surface $50k+ app concepts worth building and selling.",
  "Claude and N8N Comparison":
    "Stop fighting two tools — fuse Claude Code with n8n and command automations that think, route, and execute without babysitting.",
  "Claude Memory Change":
    "Stateless agents forget your empire — install persistent memory architecture so every workflow remembers context and compounds intelligence.",
  "Claude Cowork Automations":
    "Solo execution caps your ceiling — deploy Claude Cowork automations that parallelize research, build, and ship across your stack.",
  "N8N Web Scraping":
    "Public data is free ammunition — scrape, structure, and route web intelligence through n8n pipelines built for operators, not hobbyists.",
  "Google Credentials Setup":
    "Broken credentials kill automations before they start — lock in Google auth the right way so your agents run without silent failure.",
  "Antigravity Complete Course":
    "Two hours to command Google's agentic surface — Antigravity is not a demo, it is deployment doctrine for the next automation era.",
  "37 N8N Tips":
    "Amateur automations leak time — absorb 37 master-level n8n tactics that separate operators from button-clickers.",
  "Claude Code Advanced Course":
    "Three hours of advanced Claude Code doctrine — move from prompt toy to production systems that ship, sell, and scale.",
  "Build and Sell with Claude":
    "Four hours. Build. Sell. 2026 — the full Claude Code operating system for creators who refuse to trade hours for output.",
  "Claude Website Hacks":
    "Design debt kills conversion — four Claude Code hacks that elevate any site to premium-grade presentation without hiring a studio.",
  "Fixing Claude Context":
    "Context drift destroys agent output — install twelve fixes that keep Claude Code locked on mission, memory, and measurable results.",
  "27 Claude Tips":
    "Twenty-seven tactical edges — shortcuts, patterns, and execution layers that compress weeks of trial-and-error into one protocol.",
  "Automated Facless Shorts":
    "Short-form without automation is invisible labour — wire AI pipelines that batch-produce faceless Shorts while you command the niche.",
  "Claude Marketing":
    "Marketing teams move slow — Claude Cowork rewrites the speed of campaign execution, research, and multi-channel deployment.",
  "Build a Rag Agent":
    "Generic AI forgets your data — build a RAG agent from zero that retrieves, reasons, and answers with your proprietary intelligence.",
  "Youtube Automations":
    "YouTube without a machine behind you is a second job — deploy insane automation stacks that publish while you architect the channel.",
  "N8N Blogging Automation":
    "SEO blogs written by hand do not scale — generate rank-ready posts in minutes through n8n blogging automation built for volume.",
  "N8N MCP Servers":
    "MCP servers unlock unlimited tool access — go beginner to pro wiring n8n into any system your empire demands.",
  "Gmail Automation":
    "Inbox chaos is operational debt — automate Gmail labelling forever and reclaim the hours elite operators refuse to waste.",
  "N8N Alternatives":
    "The old n8n curriculum is obsolete — learn the 2026 stack that agents, MCP, and Claude Code operators actually deploy.",
  "Vibe Coding Masterclass":
    "Vibe coding is the new compile layer — master Gemini 3.1 + Antigravity and ship products at the speed ideas arrive.",
  "Agentic Workflow for Businesses":
    "Businesses that automate last lose first — architect agentic workflows that execute revenue tasks without headcount bloat.",

  // — AI Content Automation —
  "Guide to Faceless Youtube":
    "Faceless YouTube in 2026 is a warfare niche — three hours of doctrine to launch channels that scale without showing your face.",
  "Understanding Youtube Policy":
    "Policy shifts liquidate lazy operators — understand what ended, what survived, and how to reposition before the algorithm buries you.",
  "Step by Step Youtube Automation":
    "Step-by-step automation doctrine — start a faceless YouTube machine in 2026 without trading your identity for views.",
  "Faceless Youtube Content":
    "One tool. Full channel. Zero face — Genspark AI compresses research, scripting, and production into a single command surface.",
  "Viral AI Movie Videos":
    "Viral movie channels are systems, not luck — replicate the AI-only production stack that turns cinematic niches into repeatable traffic.",
  "High RPM Finance Videos":
    "Finance RPM is a math game — full blueprint for AI finance videos engineered for high RPM, retention, and scalable publishing.",
  "Viral 3D Animated Videos":
    "3D animation used to require studios — produce viral 3D content with free AI tools and own the visual niche competitors cannot afford.",
  "Create AI Influencer":
    "Synthetic influence is the new frontier — build a viral AI persona with the same leverage as human creators, minus the liability.",
  "Viral AI Documentary Videos":
    "Documentary channels dominate watch time — full course on viral AI documentary production using free tools and ruthless consistency.",
  "Viral Philosophy Videos":
    "Philosophy audiences binge — deploy free AI tools to build a viral philosophy channel that educates, retains, and monetizes.",
  "Viral Prehistoric Videos":
    "Prehistoric niches print views — full course on faceless prehistoric channels built entirely with AI production pipelines.",
  "Viral AI 3D Documentary Videos":
    "Clone what already won — reverse-engineer a viral 3D documentary channel and redeploy the stack under your command.",
  "Viral Geography Videos":
    "Geography Shorts explode on autopilot — full guide to AI-only geography content that hooks in three seconds and scales in bulk.",
  "Viral Physics Videos":
    "Universe documentaries own curiosity — step-by-step AI channel build for cosmic niches with infinite content runway.",
  "How to go Viral":
    "Five thousand videos dissected — viral is not random; it is pattern. Install the evidence layer most creators never see.",
  "50 Faceless Niches":
    "Niche selection decides everything — fifty faceless niches explained so you deploy where competition is weak.",
  "Creating Bulk Shorts":
    "Volume wins Shorts — generate one thousand Shorts with free AI bulk automation built for operators.",
  "The Youtube Algorithm":
    "Seventy channels cracked open — decode the new algorithm signals faceless operators use to stay ahead of policy and competition.",
  "Banned Youtube Niches":
    "Banned niches destroy channels overnight — know what is dead, what replaced it, and where to redeploy capital and attention.",
  "AI Youtube Scripts":
    "Scripts are the weapon — learn the writing doctrine behind faceless videos that accumulate hundreds of millions of views.",
  "Faceless Finance Content":
    "Finance faceless is crowded — smart channel architecture exposed so you build RPM-rich finance content without copying noise.",
  "New Shorts Niche":
    "First movers own Shorts — exploit a new niche exploding now before saturation turns edge into commodity.",
  "AI Motion Graphics":
    "Motion graphics used to take days — produce broadcast-grade motion content in minutes with AI pipelines built for speed.",
  "Viral Stickman Videos":
    "Stickman POV is dominating feeds — full guide to the viral faceless format competitors underestimate until it is too late.",
  "AI Workflow for Youtube":
    "NotebookLM is the hidden research engine — deploy the workflow elite YouTubers use to script, clone, and outproduce channels.",
  "Viral 3D FERN Videos":
    "FERN 3D style documentary is a category killer — create viral 3D documentary videos with AI and own the aesthetic.",
  "Viral Life Advice Videos":
    "Life advice niches never sleep — full course on viral life advice videos using only free AI tools and systematic publishing.",
  "Viral Inspirational Videos":
    "Inspirational finance merges emotion and RPM — create viral finance motivation videos with free AI and scale the format.",
  "Clone Any Content":
    "Competitor channels are blueprints — clone any YouTube channel with NotebookLM and redeploy proven formats faster.",

  // — Trading —
  "The Scalpel Protocol: Architecting Wealth on the 1-Minute Chart":
    resolveTradingModuleTeaser("The Scalpel Protocol: Architecting Wealth on the 1-Minute Chart"),
  "Strategies of a Master Trader": resolveTradingModuleTeaser("Strategies of a Master Trader"),
  "Setups of a Master Trader": resolveTradingModuleTeaser("Setups of a Master Trader"),
  "Secrets of a Master Trader": resolveTradingModuleTeaser("Secrets of a Master Trader"),
};

export function resolveVaultModuleTeaser(title: string, pack: VaultPackKey, planSlug?: string): string {
  if (pack === "agentic_ai") {
    const curated = curatedAgenticAiDescription(planSlug, title);
    if (curated) return agenticAiTeaser(curated);
  }
  if (pack === "ai_content_automation") {
    const curated = curatedAiContentDescription(planSlug, title);
    if (curated) return aiContentTeaser(curated);
  }
  if (pack === "trading_technical_analysis") {
    const curated = curatedTradingVaultDescription(planSlug, title);
    if (curated) return tradingVaultDescriptionTeaser(curated, planSlug);
    const moduleTeaser = VAULT_MODULE_TEASERS[title];
    if (moduleTeaser) return moduleTeaser;
    const index = TRADING_SUBMODULES.findIndex((row) => row.title === title);
    if (index >= 0) return resolveTradingSubmoduleTeaser(index, title, TRADING_SUBMODULES[index]?.slug);
  }
  const custom = VAULT_MODULE_TEASERS[title];
  if (custom) return custom;
  const lead = PACK_FRAMING[pack].teaserLead;
  const short = title.length > 72 ? `${title.slice(0, 69)}…` : title;
  return `${lead} ${short}`;
}

export function resolveVaultModuleDetail(title: string, pack: VaultPackKey, planSlug?: string): string {
  if (pack === "agentic_ai") {
    const curated = curatedAgenticAiDescription(planSlug, title);
    if (curated) return curated;
  }
  if (pack === "ai_content_automation") {
    const curated = curatedAiContentDescription(planSlug, title);
    if (curated) return curated;
  }
  if (pack === "trading_technical_analysis") {
    const curated = curatedTradingVaultDescription(planSlug, title);
    if (curated) return curated;
    if (TRADING_MODULE_DESCRIPTIONS[title]) return resolveTradingModuleDetail(title, planSlug);
    const index = TRADING_SUBMODULES.findIndex((row) => row.title === title);
    if (index >= 0) {
      const row = TRADING_SUBMODULES[index];
      const teaser = resolveTradingSubmoduleTeaser(index, title, row?.slug);
      return `${teaser} Buy once — your dashboard records ownership. Curriculum access activates when the module deploys in the vault. No vanity access. Only controlled entitlement under your Syndicate identity.`;
    }
    return `${TRADING_PACK_DESCRIPTION} Buy once — your dashboard records ownership. Curriculum access activates when the module deploys in the vault.`;
  }
  const teaser = VAULT_MODULE_TEASERS[title] ?? title;
  const lead = PACK_FRAMING[pack].detailLead;
  return `${lead} ${teaser} Buy once — your dashboard records ownership. Curriculum access activates when the module deploys in the vault. No vanity access. Only controlled entitlement under your Syndicate identity.`;
}
