"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import {
  confirmPlaylistCheckoutSuccess,
  fetchPublicStreamPlaylists,
  fetchStreamPlaylists,
  type StreamPlaylistListItem,
} from "@/lib/streaming-api";
import { focusProgramCardWithRetries, scrollProgramCardIntoView } from "@/lib/programCardScroll";
import { historyReplaceUrl } from "@/lib/historyUrl";
import {
  fillMissingPublicProgramPlaylists,
  normalizeLevel1ProgramPlaylists,
  resolveProgramPlaylistHighlightId,
  resolveProgramPlaylistHighlightSlug,
  resolveProgramPlaylistThumbnail,
  resolveProgramPlaylistTitle,
} from "@/lib/programPlaylistCatalog";
import {
  PUBLIC_BUSINESS_MODEL_SLUG_ORDER,
  PUBLIC_LEVEL1_PLAYLIST_SLUGS,
  PUBLIC_PSYCHOLOGY_SLUG_ORDER,
} from "@/lib/level1ProgramCatalog";
import {
  programPlaylistDeepLink,
  programSlugDeepLink,
  supportsProgramHashDeepLink,
  readProgramDetailsHash,
  writeProgramDetailsHash,
  clearProgramDetailsHash,
  parsePackDeepLinkSlug,
} from "@/lib/programPlaylistThumbnails";
import { useDeferredVisualEffects } from "@/hooks/useDeferredVisualEffects";
import { useLiteVisualViewport } from "@/hooks/useLiteVisualViewport";
import { PLAYLIST_CATEGORY_HEADING_CLASS, STREAM_PLAYLIST_CATEGORY_HEADING_LINES } from "@/lib/streamPlaylistCategoryLabels";
import { ProgramPlaylistCoverImage } from "@/components/programs/ProgramPlaylistCoverImage";
import { Level1CategoryUnlockAllButton } from "@/components/programs/Level1CategoryUnlockAllButton";
import { categoryPlaylistsFullyUnlocked } from "@/lib/level1CategoryPacks";
import {
  PROGRAM_CARD_FRAME,
  PROGRAM_CARD_INFO_INSET,
  PROGRAM_CARD_INFO_PANEL,
  PROGRAM_CARD_INNER_SHELL,
  PROGRAM_CARD_LANDSCAPE_MEDIA,
  PROGRAM_CARD_LANDSCAPE_MEDIA_OVERLAY,
  PROGRAM_CARD_MOBILE_ACTIONS_FACE,
  PROGRAM_CARD_MOBILE_INFO_FACE,
  PROGRAM_CARD_MOBILE_PRICE_BADGE_FACE,
  PROGRAM_CARD_MOBILE_TITLE_FACE,
  PROGRAM_CARD_TITLE_SLOT,
  PROGRAM_CARD_STATS_SLOT,
} from "@/components/programs/programCardMedia";
import { ProgramCardStatsLines } from "@/components/programs/ProgramCardStatsLines";
import { NeonStatGrid } from "@/components/programs/OfferInclusionsStatGrid";
import { level1ProgramNeonStats } from "@/components/programs/level1ProgramCardStats";
import { streamPlaylistCardStats } from "@/components/programs/vaultProgramCardStats";
import { cn } from "@/lib/cn";
import { useCurrency } from "@/contexts/CurrencyContext";
import { hasSimpleAuthSessionClient } from "@/lib/portal-api";
import { ProgramPlaylistDescriptionModal } from "@/components/programs/ProgramPlaylistDescriptionModal";
import { useUnlockCartOptional } from "@/components/programs/UnlockCartContext";
import { useUnlockActivation } from "@/components/programs/UnlockActivationContext";
import {
  cartItemKey,
  isPlaylistUnlockCartEligible,
  playlistToCartItem,
} from "@/lib/unlockCart";
import { lazyToast, lazyToastSuccess } from "@/lib/lazyUnlockCheckout";
import { PackDemoWatchButton } from "@/components/programs/PackDemoWatchButton";
import { hasPublicDemo } from "@/components/programs/packDemoLinks";

function playlistProgramsReturnHref(pl: StreamPlaylistListItem): string {
  const slug = pl.slug?.trim();
  if (slug && PUBLIC_LEVEL1_PLAYLIST_SLUGS.has(slug)) {
    return programSlugDeepLink(slug);
  }
  return programPlaylistDeepLink(pl.id);
}

/** Demo map keys checkout/vault plan ids (`agentic_ai_c01`), not stream slugs (`vault-agentic_ai_c01`). */
function playlistDemoPlan(pl: StreamPlaylistListItem): string {
  return (pl.vault_plan_slug || pl.slug || "").trim();
}

const PROGRAM_CARD_BACKGROUNDS: readonly string[] = [
  "from-amber-600/85 via-orange-900/50 to-black",
  "from-rose-600/85 via-red-950/55 to-black",
  "from-violet-600/85 via-purple-950/50 to-black",
  "from-emerald-600/80 via-teal-950/50 to-black",
  "from-sky-600/85 via-blue-950/50 to-black",
  "from-fuchsia-600/80 via-pink-950/45 to-black",
];

const PLAYLIST_CARD_THEMES = [
  {
    spotlightA: "217,70,239",
    spotlightB: "139,92,246",
    glow: "shadow-[0_14px_38px_rgba(0,0,0,0.58),0_0_0_1px_rgba(196,181,253,0.42),0_0_58px_rgba(139,92,246,0.5),0_0_110px_rgba(217,70,239,0.26)]",
    ring: "from-violet-300/95 via-purple-400/95 to-fuchsia-300/95",
    aura: "bg-[radial-gradient(circle_at_center,rgba(217,70,239,0.42)_0%,rgba(139,92,246,0.28)_35%,rgba(0,0,0,0)_75%)]",
    spark: "from-fuchsia-200/0 via-fuchsia-200/85 to-white/0",
    title: "text-white",
    infoPanel: "border-fuchsia-300/35 bg-fuchsia-950/28",
    dominantBorder: "border-fuchsia-300/75",
  },
  {
    spotlightA: "34,211,238",
    spotlightB: "14,165,233",
    glow: "shadow-[0_14px_38px_rgba(0,0,0,0.58),0_0_0_1px_rgba(103,232,249,0.42),0_0_58px_rgba(34,211,238,0.5),0_0_110px_rgba(14,165,233,0.24)]",
    ring: "from-cyan-300/95 via-sky-400/95 to-blue-300/95",
    aura: "bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.4)_0%,rgba(14,165,233,0.28)_35%,rgba(0,0,0,0)_75%)]",
    spark: "from-cyan-200/0 via-cyan-100/85 to-white/0",
    title: "text-white",
    infoPanel: "border-cyan-300/35 bg-cyan-950/28",
    dominantBorder: "border-cyan-300/75",
  },
  {
    spotlightA: "52,211,153",
    spotlightB: "16,185,129",
    glow: "shadow-[0_14px_38px_rgba(0,0,0,0.58),0_0_0_1px_rgba(110,231,183,0.42),0_0_58px_rgba(52,211,153,0.5),0_0_110px_rgba(16,185,129,0.24)]",
    ring: "from-emerald-300/95 via-teal-400/95 to-lime-300/95",
    aura: "bg-[radial-gradient(circle_at_center,rgba(52,211,153,0.42)_0%,rgba(16,185,129,0.28)_35%,rgba(0,0,0,0)_75%)]",
    spark: "from-emerald-200/0 via-emerald-100/85 to-white/0",
    title: "text-white",
    infoPanel: "border-emerald-300/35 bg-emerald-950/28",
    dominantBorder: "border-emerald-300/75",
  },
  {
    spotlightA: "245,158,11",
    spotlightB: "234,88,12",
    glow: "shadow-[0_14px_38px_rgba(0,0,0,0.58),0_0_0_1px_rgba(251,191,36,0.42),0_0_58px_rgba(245,158,11,0.52),0_0_110px_rgba(245,158,11,0.26)]",
    ring: "from-amber-300/95 via-yellow-400/95 to-orange-300/95",
    aura: "bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.45)_0%,rgba(234,88,12,0.28)_35%,rgba(0,0,0,0)_75%)]",
    spark: "from-amber-100/0 via-amber-100/90 to-white/0",
    title: "text-white",
    infoPanel: "border-amber-300/35 bg-amber-950/28",
    dominantBorder: "border-amber-300/75",
  },
] as const;

function parseNumber(value: string | number | null | undefined): number {
  const n = typeof value === "number" ? value : Number.parseFloat(String(value ?? "0"));
  return Number.isFinite(n) ? n : 0;
}

type Props = {
  title?: string;
  subtitle?: string;
  className?: string;
  /** Scroll to and open details for this playlist when arriving from a deep link. */
  highlightPlaylistId?: number;
  /** SSR / parent-fetched playlists for instant first paint on /programs. */
  initialPlaylists?: StreamPlaylistListItem[];
};

function sortPlaylistsBySlugOrder(
  playlists: StreamPlaylistListItem[],
  order: readonly string[],
): StreamPlaylistListItem[] {
  const rank = new Map(order.map((slug, index) => [slug, index]));
  return [...playlists].sort((a, b) => {
    const aRank = rank.get(a.slug?.trim().toLowerCase() ?? "") ?? 999;
    const bRank = rank.get(b.slug?.trim().toLowerCase() ?? "") ?? 999;
    return aRank - bRank;
  });
}

export function PlaylistCardsSection({
  title = "Programs",
  subtitle = "All playlists added from admin are shown here. Open dashboard to continue learning.",
  className,
  highlightPlaylistId,
  initialPlaylists,
}: Props) {
  const { formatPrice: formatLocalizedPrice } = useCurrency();
  const readInitialPlaylistsFromSession = (): StreamPlaylistListItem[] => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.sessionStorage.getItem("syn:streaming:playlists:v1");
      if (!raw) return [];
      const parsed = JSON.parse(raw) as { data?: StreamPlaylistListItem[] };
      return Array.isArray(parsed?.data) ? parsed.data : [];
    } catch {
      return [];
    }
  };
  const router = useRouter();
  const fxReady = useDeferredVisualEffects();
  const liteViewport = useLiteVisualViewport();
  const [playlists, setPlaylists] = useState<StreamPlaylistListItem[]>(() =>
    fillMissingPublicProgramPlaylists(
      Array.isArray(initialPlaylists) && initialPlaylists.length > 0
        ? initialPlaylists
        : readInitialPlaylistsFromSession(),
    ),
  );
  const [error, setError] = useState<string | null>(null);
  const [descriptionModalPlaylist, setDescriptionModalPlaylist] = useState<StreamPlaylistListItem | null>(null);
  const [highlightedPlaylistId, setHighlightedPlaylistId] = useState<number | null>(null);
  const unlockCart = useUnlockCartOptional();
  const { ensureUnlockReady } = useUnlockActivation();
  const highlightHandledRef = useRef(false);
  const detailsOpenedFromHashRef = useRef(false);
  const pendingDetailsHashRef = useRef(false);
  /** Skip globe deep-link scroll/open when URL was updated from an in-app Details click. */
  const skipHighlightDeepLinkRef = useRef(false);
  const descriptionModalPlaylistRef = useRef<StreamPlaylistListItem | null>(null);

  useEffect(() => {
    let cancelled = false;
    const hasInitial =
      Array.isArray(initialPlaylists) && initialPlaylists.length > 0;

    const refresh = async () => {
      try {
        const authed = hasSimpleAuthSessionClient();
        const list = authed
          ? await fetchStreamPlaylists({ allowPublicFallback: true, forceRefresh: true })
          : await fetchPublicStreamPlaylists();
        if (!cancelled) {
          setPlaylists(fillMissingPublicProgramPlaylists(Array.isArray(list) ? list : []));
          setError(null);
        }
      } catch {
        // Keep SSR / session / curated fallbacks — no banner when API is unreachable.
      }
    };

    // SSR already filled cards — defer network refresh so Slow 4G LCP isn't contested.
    if (hasInitial) {
      let idleHandle: number | undefined;
      let safetyHandle: number | undefined;
      const schedule = () => {
        if (cancelled) return;
        void refresh();
      };
      const opts: AddEventListenerOptions = { once: true, passive: true };
      window.addEventListener("pointerdown", schedule, opts);
      window.addEventListener("touchstart", schedule, opts);
      window.addEventListener("scroll", schedule, opts);
      const runIdle = () => {
        if (typeof window.requestIdleCallback === "function") {
          idleHandle = window.requestIdleCallback(schedule, { timeout: 4000 });
        } else {
          schedule();
        }
      };
      safetyHandle = window.setTimeout(runIdle, 4500);
      return () => {
        cancelled = true;
        window.removeEventListener("pointerdown", schedule);
        window.removeEventListener("touchstart", schedule);
        window.removeEventListener("scroll", schedule);
        if (safetyHandle !== undefined) window.clearTimeout(safetyHandle);
        if (idleHandle !== undefined && typeof window.cancelIdleCallback === "function") {
          window.cancelIdleCallback(idleHandle);
        }
      };
    }

    void refresh();
    return () => {
      cancelled = true;
    };
  }, [initialPlaylists?.length]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = (params.get("playlist_checkout") || "").trim();
    const sessionId = (params.get("session_id") || "").trim();
    if (status !== "success" || !sessionId) return;
    if (!hasSimpleAuthSessionClient()) return;
    void (async () => {
      try {
        await confirmPlaylistCheckoutSuccess(sessionId);
        const list = await fetchPublicStreamPlaylists();
        setPlaylists(fillMissingPublicProgramPlaylists(Array.isArray(list) ? list : []));
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Payment confirmation failed.");
      } finally {
        const clean = new URL(window.location.href);
        clean.searchParams.delete("playlist_checkout");
        clean.searchParams.delete("session_id");
        clean.searchParams.delete("playlist_id");
        historyReplaceUrl(clean.toString());
      }
    })();
  }, []);

  const visiblePlaylists = useMemo(
    () => normalizeLevel1ProgramPlaylists(playlists),
    [playlists],
  );
  const businessPsychologyPlaylists = useMemo(
    () =>
      sortPlaylistsBySlugOrder(
        visiblePlaylists.filter((pl) => pl.category !== "business_model"),
        PUBLIC_PSYCHOLOGY_SLUG_ORDER,
      ),
    [visiblePlaylists],
  );
  const businessModelPlaylists = useMemo(
    () =>
      sortPlaylistsBySlugOrder(
        visiblePlaylists.filter((pl) => pl.category === "business_model"),
        PUBLIC_BUSINESS_MODEL_SLUG_ORDER,
      ),
    [visiblePlaylists],
  );
  const mobilePairedRows = useMemo(() => {
    const maxLen = Math.max(businessPsychologyPlaylists.length, businessModelPlaylists.length);
    return Array.from({ length: maxLen }, (_, idx) => ({
      psychology: businessPsychologyPlaylists[idx] ?? null,
      model: businessModelPlaylists[idx] ?? null,
      idx,
    }));
  }, [businessPsychologyPlaylists, businessModelPlaylists]);

  const psychologyPackUnlocked = useMemo(
    () => categoryPlaylistsFullyUnlocked(visiblePlaylists, "business_psychology"),
    [visiblePlaylists],
  );
  const modelsPackUnlocked = useMemo(
    () => categoryPlaylistsFullyUnlocked(visiblePlaylists, "business_model"),
    [visiblePlaylists],
  );

  useEffect(() => {
    // Don't wipe handled flags when we intentionally synced the URL from Details UI.
    if (skipHighlightDeepLinkRef.current) return;
    highlightHandledRef.current = false;
    detailsOpenedFromHashRef.current = false;
  }, [highlightPlaylistId]);

  useEffect(() => {
    descriptionModalPlaylistRef.current = descriptionModalPlaylist;
  }, [descriptionModalPlaylist]);

  const openProgramDetailsFromHash = useCallback(() => {
    if (!readProgramDetailsHash() || !visiblePlaylists.length) return false;
    // Prefer live address-bar query (updated on every Details open) over React searchParams.
    const params = new URLSearchParams(window.location.search);
    const slugParam = params.get("slug")?.trim().toLowerCase() ?? "";
    // Pack marketing URLs (`?slug=money-mastery#details`) are owned by Elite Offers — never
    // fall back to the first Level-1 card (that was opening Hustle Hard incorrectly).
    if (parsePackDeepLinkSlug(slugParam)) return false;
    const programParam = Number.parseInt(params.get("program") || "", 10);
    const fromUrlSlug = slugParam
      ? resolveProgramPlaylistHighlightSlug(playlists, slugParam)
      : null;
    const fromUrlProgram =
      Number.isFinite(programParam) && programParam > 0
        ? resolveProgramPlaylistHighlightId(playlists, programParam) ?? programParam
        : null;
    const fromHighlight =
      highlightPlaylistId != null
        ? resolveProgramPlaylistHighlightId(playlists, highlightPlaylistId) ?? highlightPlaylistId
        : null;
    // If the URL has an explicit slug/program that is not a Level-1 playlist, do nothing.
    if (slugParam && fromUrlSlug == null && fromUrlProgram == null && fromHighlight == null) {
      return false;
    }
    const preferredId = fromUrlSlug ?? fromUrlProgram ?? fromHighlight;
    if (preferredId == null) return false;
    const eligible = (pl: StreamPlaylistListItem) =>
      supportsProgramHashDeepLink({
        id: pl.id,
        slug: pl.slug,
        title: pl.title,
        vault_plan_slug: pl.vault_plan_slug,
      });
    const resolvedTarget = visiblePlaylists.find((pl) => pl.id === preferredId && eligible(pl));
    if (!resolvedTarget) return false;
    // Already showing this program — don't clear/reopen (avoids flicker when URL syncs).
    if (descriptionModalPlaylistRef.current?.id === resolvedTarget.id) {
      detailsOpenedFromHashRef.current = true;
      pendingDetailsHashRef.current = false;
      return true;
    }
    detailsOpenedFromHashRef.current = true;
    pendingDetailsHashRef.current = false;
    setHighlightedPlaylistId(null);
    descriptionModalPlaylistRef.current = resolvedTarget;
    setDescriptionModalPlaylist(resolvedTarget);
    return true;
  }, [visiblePlaylists, playlists, highlightPlaylistId]);

  useLayoutEffect(() => {
    if (!highlightPlaylistId || !visiblePlaylists.length) return;
    // In-app Details/spotlight URL sync must not re-run globe deep-link scroll/open.
    if (skipHighlightDeepLinkRef.current) {
      skipHighlightDeepLinkRef.current = false;
      highlightHandledRef.current = true;
      return;
    }
    const resolved =
      resolveProgramPlaylistHighlightId(playlists, highlightPlaylistId) ?? highlightPlaylistId;
    const target = visiblePlaylists.find((pl) => pl.id === resolved);
    if (!target) return;

    if (
      readProgramDetailsHash() &&
      supportsProgramHashDeepLink({
        id: target.id,
        slug: target.slug,
        title: target.title,
        vault_plan_slug: target.vault_plan_slug,
      })
    ) {
      highlightHandledRef.current = true;
      openProgramDetailsFromHash();
      return;
    }

    if (highlightHandledRef.current) return;
    highlightHandledRef.current = true;

    // One instant center + glow in the same layout pass (no delayed re-scrolls).
    const hit = () => {
      if (scrollProgramCardIntoView(target.id, { behavior: "auto" })) {
        setHighlightedPlaylistId(target.id);
        return true;
      }
      return false;
    };

    if (hit()) {
      const clearHighlight = window.setTimeout(() => setHighlightedPlaylistId(null), 22000);
      return () => window.clearTimeout(clearHighlight);
    }

    const cancelScroll = focusProgramCardWithRetries(
      target.id,
      () => setHighlightedPlaylistId(target.id),
      { behavior: "auto", delays: [50, 150, 350, 700] },
    );
    const clearHighlight = window.setTimeout(() => setHighlightedPlaylistId(null), 22000);
    return () => {
      cancelScroll();
      window.clearTimeout(clearHighlight);
    };
  }, [highlightPlaylistId, visiblePlaylists, playlists, openProgramDetailsFromHash]);

  // Retry `#details` once playlists are ready, and on every hash re-entry / address-bar navigation.
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.history.scrollRestoration = "manual";
    } catch {
      // ignore
    }

    const syncFromHash = () => {
      if (skipHighlightDeepLinkRef.current) return;
      if (!readProgramDetailsHash()) {
        pendingDetailsHashRef.current = false;
        return;
      }
      pendingDetailsHashRef.current = true;
      detailsOpenedFromHashRef.current = false;
      highlightHandledRef.current = false;
      openProgramDetailsFromHash();
    };

    // Initial / playlist-ready open only — not on every callback identity change while modal is open.
    if (
      (readProgramDetailsHash() || pendingDetailsHashRef.current) &&
      !descriptionModalPlaylistRef.current
    ) {
      openProgramDetailsFromHash();
    }

    window.addEventListener("hashchange", syncFromHash);
    window.addEventListener("popstate", syncFromHash);
    window.addEventListener("pageshow", syncFromHash);
    return () => {
      window.removeEventListener("hashchange", syncFromHash);
      window.removeEventListener("popstate", syncFromHash);
      window.removeEventListener("pageshow", syncFromHash);
    };
  }, [openProgramDetailsFromHash, visiblePlaylists.length]);

  const spotlightClearTimerRef = useRef<number | null>(null);

  const applyProgramSpotlight = useCallback((programId: number) => {
    if (spotlightClearTimerRef.current != null) {
      window.clearTimeout(spotlightClearTimerRef.current);
      spotlightClearTimerRef.current = null;
    }
    const run = () => {
      scrollProgramCardIntoView(programId, { behavior: "auto" });
      setHighlightedPlaylistId(programId);
      spotlightClearTimerRef.current = window.setTimeout(() => {
        setHighlightedPlaylistId(null);
        spotlightClearTimerRef.current = null;
      }, 22000);
    };
    // After modal unmount / scroll-lock release, center + glow.
    window.requestAnimationFrame(() => {
      run();
      window.setTimeout(run, 40);
    });
  }, []);

  const openProgramDetails = (pl: StreamPlaylistListItem) => {
    setDescriptionModalPlaylist(pl);
    descriptionModalPlaylistRef.current = pl;
    if (
      supportsProgramHashDeepLink({
        id: pl.id,
        slug: pl.slug,
        title: pl.title,
        vault_plan_slug: pl.vault_plan_slug,
      })
    ) {
      // replaceState only — avoid router.replace (re-triggers highlight deep-link → modal flicker).
      skipHighlightDeepLinkRef.current = true;
      highlightHandledRef.current = true;
      detailsOpenedFromHashRef.current = true;
      writeProgramDetailsHash({ id: pl.id, slug: pl.slug });
      // Expire skip so a later real globe deep-link still works.
      window.setTimeout(() => {
        skipHighlightDeepLinkRef.current = false;
      }, 100);
    }
  };

  const closeDescriptionModal = () => {
    const pl = descriptionModalPlaylist;
    const spotlightAfterClose =
      !!pl &&
      supportsProgramHashDeepLink({
        id: pl.id,
        slug: pl.slug,
        title: pl.title,
        vault_plan_slug: pl.vault_plan_slug,
      });
    setDescriptionModalPlaylist(null);
    descriptionModalPlaylistRef.current = null;
    detailsOpenedFromHashRef.current = false;
    pendingDetailsHashRef.current = false;
    skipHighlightDeepLinkRef.current = true;
    highlightHandledRef.current = true;
    clearProgramDetailsHash(pl ? { id: pl.id, slug: pl.slug } : undefined);
    window.setTimeout(() => {
      skipHighlightDeepLinkRef.current = false;
    }, 100);
    if (spotlightAfterClose && pl) {
      // Wait for modal exit fade + scroll unlock, then spotlight (avoids close jump).
      window.setTimeout(() => applyProgramSpotlight(pl.id), 240);
    }
  };

  const spotlightActive = highlightedPlaylistId != null;

  useEffect(() => {
    if (!spotlightActive) return;
    document.body.classList.add("globe-program-spotlight");
    return () => document.body.classList.remove("globe-program-spotlight");
  }, [spotlightActive]);

  useEffect(() => {
    // Warm first visible cover images so public route transitions feel snappier.
    const topCovers = visiblePlaylists
      .map((pl) => resolveProgramPlaylistThumbnail(pl, null))
      .filter((src): src is string => Boolean(src))
      .slice(0, 8);
    topCovers.forEach((src) => {
      const img = new Image();
      img.decoding = "async";
      img.src = src;
    });
  }, [visiblePlaylists]);

  const activeSpotlightTheme = useMemo(() => {
    if (highlightedPlaylistId == null) return null;
    const idx = visiblePlaylists.findIndex((pl) => pl.id === highlightedPlaylistId);
    const themeIdx = idx >= 0 ? idx : 0;
    return PLAYLIST_CARD_THEMES[themeIdx % PLAYLIST_CARD_THEMES.length];
  }, [highlightedPlaylistId, visiblePlaylists]);
  const sectionSpotlightStyle = activeSpotlightTheme
    ? ({
        ["--spotlight-a" as string]: activeSpotlightTheme.spotlightA,
        ["--spotlight-b" as string]: activeSpotlightTheme.spotlightB,
      } as CSSProperties)
    : undefined;

  const requestPlaylistUnlock = (pl: StreamPlaylistListItem, cardTitle: string) => {
    void (async () => {
      if (pl.is_unlocked) {
        router.push(`/dashboard/programs?playlist=${pl.id}`);
        return;
      }
      if (pl.is_coming_soon) return;
      await ensureUnlockReady();
      if (unlockCart && isPlaylistUnlockCartEligible(pl)) {
        const thumb = resolveProgramPlaylistThumbnail(pl, null) || pl.cover_image_url || undefined;
        const added = unlockCart.addPlaylist(pl, cardTitle, thumb || undefined);
        if (added) {
          void lazyToastSuccess(`Added to unlock bucket — ${cardTitle}`, { duration: 2800 });
        } else {
          void lazyToast(`Already in unlock bucket — ${cardTitle}`, { duration: 2200 });
          unlockCart.setPanelExpanded(true);
        }
        return;
      }
      setError("This program cannot be added to the unlock bucket right now.");
    })();
  };

  const descriptionUnlockLabel = (() => {
    const pl = descriptionModalPlaylist;
    if (!pl) return "Unlock";
    if (pl.is_coming_soon) return "Coming Soon";
    if (pl.is_unlocked) return "Open Program";
    const title = resolveProgramPlaylistTitle(pl);
    if (unlockCart?.isInCartKey(cartItemKey(playlistToCartItem(pl, title)))) return "In bucket";
    return "Unlock";
  })();

  const descriptionPriceLabel = descriptionModalPlaylist
    ? formatLocalizedPrice(parseNumber(descriptionModalPlaylist.price))
    : null;

  const descriptionRestoreScroll = !(
    descriptionModalPlaylist &&
    supportsProgramHashDeepLink({
      id: descriptionModalPlaylist.id,
      slug: descriptionModalPlaylist.slug,
      title: descriptionModalPlaylist.title,
      vault_plan_slug: descriptionModalPlaylist.vault_plan_slug,
    })
  );

  const renderPlaylistCard = (pl: StreamPlaylistListItem, j: number) => {
    /** Library is below-fold on /programs — always lazy covers (mobile SI / FCP). */
    const grad = PROGRAM_CARD_BACKGROUNDS[j % PROGRAM_CARD_BACKGROUNDS.length];
    const cardTitle = resolveProgramPlaylistTitle(pl);
    const playlistThemeIdx = visiblePlaylists.findIndex((item) => item.id === pl.id);
    const themeIdx = playlistThemeIdx >= 0 ? playlistThemeIdx : j;
    const theme = PLAYLIST_CARD_THEMES[themeIdx % PLAYLIST_CARD_THEMES.length];
    const price = parseNumber(pl.price);
    const isSpotlight = highlightedPlaylistId === pl.id;
    const comingSoon = !!pl.is_coming_soon;
    const inCart = unlockCart?.isInCartKey(cartItemKey(playlistToCartItem(pl, cardTitle))) ?? false;
    const showIdleGlow = !spotlightActive;
    /** Desktop only after fxReady — mobile/iPad: border only (no blur/neon glow). */
    const showFancyFx = showIdleGlow && fxReady && !liteViewport;
    const spotlightStyle = isSpotlight
      ? ({
          ["--spotlight-a" as string]: theme.spotlightA,
          ["--spotlight-b" as string]: theme.spotlightB,
        } as CSSProperties)
      : undefined;
    return (
      <article
        id={`program-playlist-${pl.id}`}
        data-program-playlist-id={pl.id}
        data-globe-spotlight={isSpotlight ? "true" : undefined}
        key={`playlist-${pl.id}`}
        style={spotlightStyle}
        className={cn(
          "program-playlist-card group/card relative flex h-full min-h-0 w-full flex-col text-left max-lg:min-h-0 max-lg:rounded-[0.85rem] lg:min-h-[16.5rem]",
          "rounded-3xl border-2 scroll-mt-32 transition-shadow duration-500",
          isSpotlight && !liteViewport ? "program-card-globe-spotlight-host" : "overflow-hidden",
          showIdleGlow && !isSpotlight && theme.dominantBorder,
          showFancyFx && !isSpotlight && theme.glow,
          isSpotlight && liteViewport && "shadow-[0_14px_38px_rgba(0,0,0,0.58)]"
        )}
      >
        {isSpotlight && !liteViewport ? (
          <>
            <span className="program-card-spotlight-field" style={spotlightStyle} aria-hidden />
            <span className={cn("program-card-spotlight-aura", theme.aura)} aria-hidden />
          </>
        ) : showFancyFx ? (
          <div
            className="programs-fx-fade pointer-events-none absolute inset-0 z-0"
            aria-hidden
          >
            <span
              className={cn(
                "pointer-events-none absolute inset-[-22%] z-0 rounded-[2.2rem] blur-[38px]",
                theme.aura
              )}
              aria-hidden
            />
            <span
              className={cn(
                "pointer-events-none absolute left-[-40%] top-[8%] z-[1] h-[24%] w-[180%] -rotate-[28deg] bg-gradient-to-r opacity-85 mix-blend-screen blur-[10px]",
                theme.spark
              )}
              aria-hidden
            />
            <span
              className={cn(
                "pointer-events-none absolute right-[-28%] top-[58%] z-[1] h-[17%] w-[130%] -rotate-[24deg] bg-gradient-to-r opacity-70 mix-blend-screen blur-[12px]",
                theme.spark
              )}
              aria-hidden
            />
            <span
              className="pointer-events-none absolute right-3 top-3 z-[2] h-10 w-10 rounded-full bg-white/45 blur-[14px] mix-blend-screen"
              aria-hidden
            />
            <span
              className={cn(
                "pointer-events-none absolute left-1/2 top-1/2 z-[1] aspect-square w-[185%] max-w-none -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r",
                theme.ring
              )}
              aria-hidden
            />
          </div>
        ) : null}
        <span
          className={cn(
            PROGRAM_CARD_FRAME,
            "z-[2] h-full",
            isSpotlight && !liteViewport && "program-card-globe-spotlight border-2",
            isSpotlight && liteViewport && "border-2",
          )}
        >
          <div className={cn(PROGRAM_CARD_INNER_SHELL, "h-full")}>
            <div className={PROGRAM_CARD_LANDSCAPE_MEDIA}>
              <ProgramPlaylistCoverImage
                playlist={pl}
                gradClassName={grad}
                loading="lazy"
                fetchPriority="auto"
                displayWidth={320}
                objectFit="cover"
              />
              {comingSoon ? (
                <span className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center px-3 text-center">
                  <span className="rounded-xl border border-amber-300/60 bg-black/80 px-4 py-2 text-[clamp(1rem,3.8vw,1.35rem)] font-black uppercase tracking-[0.14em] text-[#f5c814] sm:text-[1.15rem]">
                    Coming Soon
                  </span>
                </span>
              ) : null}
              <div className={PROGRAM_CARD_LANDSCAPE_MEDIA_OVERLAY} />
              <div className={cn("program-playlist-card__price-badge absolute bottom-2 left-2 z-[6] sm:bottom-2.5 sm:left-2.5", PROGRAM_CARD_MOBILE_PRICE_BADGE_FACE)}>
                <span
                  className="program-playlist-card__pack-price-badge shrink-0 border border-emerald-300/50 bg-[#03140d]/95 tabular-nums text-emerald-100 shadow-[0_0_16px_rgba(52,211,153,0.28)]"
                  style={{ fontFeatureSettings: '"tnum" 1, "lnum" 1' }}
                >
                  <span className="program-playlist-card__pack-price-badge__amount">{formatLocalizedPrice(price)}</span>
                  <span className="program-playlist-card__pack-price-badge__suffix text-emerald-200/80">lifetime</span>
                </span>
              </div>
            </div>
            <div
              className={cn(
                PROGRAM_CARD_INFO_INSET,
                PROGRAM_CARD_INFO_PANEL,
                PROGRAM_CARD_MOBILE_INFO_FACE,
                "rounded-xl border-2 px-2.5 py-2 max-lg:px-1 max-lg:py-1.5 sm:px-3 sm:py-2.5",
                theme.infoPanel,
                "bg-[#04060d] shadow-[0_10px_30px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.12)]"
              )}
            >
              <div
                className={cn(
                  "program-card-title text-left text-[clamp(13px,3.4vw,18px)] font-black uppercase leading-snug tracking-[0.04em] sm:text-[clamp(14px,2.2vw,17px)] sm:tracking-[0.07em]",
                  PROGRAM_CARD_MOBILE_TITLE_FACE,
                  PROGRAM_CARD_TITLE_SLOT,
                  theme.title,
                )}
              >
                {cardTitle}
              </div>
              {!comingSoon ? (
                <div className={PROGRAM_CARD_STATS_SLOT}>
                  {(() => {
                    const neonStats = level1ProgramNeonStats({
                      id: pl.id,
                      slug: pl.slug,
                      videoCount: pl.video_count,
                    });
                    if (neonStats) {
                      return (
                        <NeonStatGrid
                          stats={neonStats}
                          compact
                          columns={neonStats.length === 3 ? 3 : 2}
                          className="mt-1"
                        />
                      );
                    }
                    return (
                      <ProgramCardStatsLines
                        stats={streamPlaylistCardStats(pl.video_count, {
                          slug: pl.slug,
                          title: pl.title,
                        })}
                        size="stream"
                        denseMobile
                        className="max-xl:mt-0.5"
                      />
                    );
                  })()}
                </div>
              ) : (
                <div className={PROGRAM_CARD_STATS_SLOT} aria-hidden />
              )}
              {hasPublicDemo(playlistDemoPlan(pl)) ? (
                <div className={cn("mt-auto shrink-0", PROGRAM_CARD_MOBILE_ACTIONS_FACE)}>
                  <PackDemoWatchButton plan={playlistDemoPlan(pl)} compact />
                </div>
              ) : null}
              <div
                className={cn(
                  "grid grid-cols-2 gap-1.5 sm:gap-2",
                  PROGRAM_CARD_MOBILE_ACTIONS_FACE,
                  hasPublicDemo(playlistDemoPlan(pl)) ? "mt-1" : "mt-auto",
                )}
              >
                <button
                  type="button"
                  onClick={() => openProgramDetails(pl)}
                  className="min-w-0 rounded-xl border border-white/40 bg-black/55 px-1.5 py-1.5 text-[clamp(9px,2.3vw,11px)] font-black uppercase tracking-[0.09em] text-white/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition hover:border-[#f5c814]/55 hover:text-[#ffe9a3] sm:px-2 sm:py-2 sm:tracking-[0.14em]"
                >
                  Details
                </button>
                <button
                  type="button"
                  disabled={comingSoon}
                  onClick={() => {
                    if (comingSoon) return;
                    requestPlaylistUnlock(pl, cardTitle);
                  }}
                  className={cn(
                    "min-w-0 rounded-xl border border-[#caa724]/90 bg-[linear-gradient(135deg,rgba(202,167,36,0.28),rgba(98,73,11,0.98))] px-1.5 py-1.5 text-[clamp(9px,2.3vw,11px)] font-black uppercase tracking-[0.09em] text-[#ffe9a3] shadow-[0_0_20px_rgba(202,167,36,0.6),inset_0_0_0_1px_rgba(202,167,36,0.35)] transition hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(202,167,36,0.9),0_0_52px_rgba(202,167,36,0.5),inset_0_0_0_1px_rgba(202,167,36,0.55)] sm:px-2 sm:py-2 sm:tracking-[0.15em]",
                    comingSoon && "cursor-not-allowed opacity-60 hover:scale-100",
                    inCart && "border-cyan-300/70 text-cyan-100",
                  )}
                >
                  {comingSoon
                    ? "Coming Soon"
                    : pl.is_unlocked
                      ? "Open Program"
                      : inCart
                        ? "In bucket"
                        : "Unlock"}
                </button>
              </div>
            </div>
          </div>
        </span>
      </article>
    );
  };

  return (
    <section
      className={cn(
        "program-playlist-library-band relative space-y-5 overflow-visible rounded-3xl px-[clamp(0.65rem,2.8vw,1.75rem)] py-2 max-lg:rounded-none max-lg:px-1.5 max-lg:py-1 sm:px-4 sm:py-3",
        className,
      )}
      data-globe-spotlight-active={spotlightActive ? "true" : undefined}
      style={sectionSpotlightStyle}
    >
      <ProgramPlaylistDescriptionModal
        playlist={descriptionModalPlaylist}
        onClose={closeDescriptionModal}
        priceLabel={descriptionPriceLabel}
        restoreScrollOnClose={descriptionRestoreScroll}
        onUnlock={
          descriptionModalPlaylist
            ? () => {
                const pl = descriptionModalPlaylist;
                const title = resolveProgramPlaylistTitle(pl);
                closeDescriptionModal();
                requestPlaylistUnlock(pl, title);
              }
            : undefined
        }
        unlockLabel={descriptionUnlockLabel}
        unlockDisabled={!!descriptionModalPlaylist?.is_coming_soon}
      />
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        {fxReady && !liteViewport ? (
          <div className="programs-fx-fade">
            <div className="absolute left-[-8%] top-[12%] h-[250px] w-[250px] rounded-full bg-fuchsia-500/20 blur-[90px] sm:h-[380px] sm:w-[380px] sm:blur-[125px]" />
            <div className="absolute right-[-10%] top-[20%] h-[260px] w-[260px] rounded-full bg-cyan-400/18 blur-[95px] sm:h-[400px] sm:w-[400px] sm:blur-[130px]" />
            <div className="absolute left-1/2 top-[48%] h-[220px] w-[220px] -translate-x-1/2 rounded-full bg-amber-300/14 blur-[90px] sm:h-[340px] sm:w-[340px] sm:blur-[120px]" />
            <div className="absolute bottom-[-15%] left-[20%] h-[230px] w-[230px] rounded-full bg-violet-400/16 blur-[95px] sm:h-[360px] sm:w-[360px] sm:blur-[130px]" />
            <div className="absolute bottom-[-12%] right-[16%] h-[230px] w-[230px] rounded-full bg-sky-300/14 blur-[95px] sm:h-[350px] sm:w-[350px] sm:blur-[125px]" />
          </div>
        ) : null}
      </div>
      {error ? <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 px-4 py-3 text-[13px] text-amber-100/90">{error}</div> : null}
      {visiblePlaylists.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-[13px] text-white/70">No playlists are published yet.</div>
      ) : null}

      {visiblePlaylists.length > 0 ? (
        <>
          <div className="mx-auto w-full max-w-[1800px] overflow-visible xl:hidden">
            <div className="mb-3 grid grid-cols-2 items-start gap-3">
              <div className="flex min-w-0 flex-col gap-2">
                <div className={PLAYLIST_CATEGORY_HEADING_CLASS.splitHeadingSlot}>
                  <div
                    className={cn(
                      PLAYLIST_CATEGORY_HEADING_CLASS.psychology,
                      PLAYLIST_CATEGORY_HEADING_CLASS.splitSize,
                      "text-balance"
                    )}
                  >
                    <span className={PLAYLIST_CATEGORY_HEADING_CLASS.twoLineStack}>
                      <span className={PLAYLIST_CATEGORY_HEADING_CLASS.twoLineLead}>
                        {STREAM_PLAYLIST_CATEGORY_HEADING_LINES.business_psychology[0]}
                      </span>
                      <span className={PLAYLIST_CATEGORY_HEADING_CLASS.twoLineTail}>
                        {STREAM_PLAYLIST_CATEGORY_HEADING_LINES.business_psychology[1]}
                      </span>
                    </span>
                  </div>
                </div>
                {businessPsychologyPlaylists.length > 0 ? (
                  <Level1CategoryUnlockAllButton
                    category="business_psychology"
                    compact
                    alreadyUnlocked={psychologyPackUnlocked}
                    postAuthNext="/programs"
                  />
                ) : null}
              </div>
              <div className="flex min-w-0 flex-col gap-2">
                <div className={PLAYLIST_CATEGORY_HEADING_CLASS.splitHeadingSlot}>
                  <div
                    className={cn(
                      PLAYLIST_CATEGORY_HEADING_CLASS.businessModels,
                      PLAYLIST_CATEGORY_HEADING_CLASS.splitSize,
                      "text-balance"
                    )}
                  >
                    <span className={PLAYLIST_CATEGORY_HEADING_CLASS.twoLineStack}>
                      <span className={PLAYLIST_CATEGORY_HEADING_CLASS.twoLineLead}>
                        {STREAM_PLAYLIST_CATEGORY_HEADING_LINES.business_model[0]}
                      </span>
                      <span className={PLAYLIST_CATEGORY_HEADING_CLASS.twoLineTail}>
                        {STREAM_PLAYLIST_CATEGORY_HEADING_LINES.business_model[1]}
                      </span>
                    </span>
                  </div>
                </div>
                {businessModelPlaylists.length > 0 ? (
                  <Level1CategoryUnlockAllButton
                    category="business_model"
                    compact
                    alreadyUnlocked={modelsPackUnlocked}
                    postAuthNext="/programs"
                  />
                ) : null}
              </div>
            </div>
            <div className="relative space-y-4 overflow-visible">
              <div
                className="pointer-events-none absolute bottom-0 left-1/2 top-0 z-10 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-[#f5c814]/90 to-transparent shadow-[0_0_10px_rgba(245,200,20,0.55)]"
                aria-hidden
              />
              {mobilePairedRows.map((row) => (
                <div key={`mobile-row-${row.idx}`} className="program-playlist-mobile-grid grid grid-cols-2 items-stretch justify-items-stretch gap-2 overflow-visible max-lg:gap-1.5 sm:gap-4">
                  <div className="flex min-h-0 min-w-0 h-full w-full">{row.psychology ? renderPlaylistCard(row.psychology, row.idx * 2) : <div aria-hidden className="h-full w-full" />}</div>
                  <div className="flex min-h-0 min-w-0 h-full w-full">{row.model ? renderPlaylistCard(row.model, row.idx * 2 + 1) : <div aria-hidden className="h-full w-full" />}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="mx-auto hidden max-w-[1800px] grid-cols-1 gap-6 overflow-visible xl:grid xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] xl:items-stretch">
            <div className="flex flex-col gap-3 overflow-visible">
              <div className={PLAYLIST_CATEGORY_HEADING_CLASS.columnHeadingSlot}>
                <div
                  className={cn(
                    PLAYLIST_CATEGORY_HEADING_CLASS.psychology,
                    PLAYLIST_CATEGORY_HEADING_CLASS.columnSize,
                    "text-balance"
                  )}
                >
                  <span className={PLAYLIST_CATEGORY_HEADING_CLASS.twoLineStack}>
                    <span className={PLAYLIST_CATEGORY_HEADING_CLASS.twoLineLead}>
                      {STREAM_PLAYLIST_CATEGORY_HEADING_LINES.business_psychology[0]}
                    </span>
                    <span className={PLAYLIST_CATEGORY_HEADING_CLASS.twoLineTail}>
                      {STREAM_PLAYLIST_CATEGORY_HEADING_LINES.business_psychology[1]}
                    </span>
                  </span>
                </div>
              </div>
              <Level1CategoryUnlockAllButton
                category="business_psychology"
                alreadyUnlocked={psychologyPackUnlocked}
                postAuthNext="/programs"
              />
              <div className="h-px w-full bg-gradient-to-r from-transparent via-fuchsia-300/90 to-transparent shadow-[0_0_14px_rgba(232,121,249,0.55)]" />
              <div className="grid grid-cols-1 items-stretch gap-4 overflow-visible min-[560px]:grid-cols-2 min-[560px]:gap-5">
                {businessPsychologyPlaylists.map((pl, j) => (
                  <div key={`psychology-slot-${pl.id}`} className="flex min-h-0 min-w-0 h-full w-full">
                    {renderPlaylistCard(pl, j)}
                  </div>
                ))}
              </div>
            </div>

            <div className="relative h-5 w-full xl:h-full xl:w-4" aria-hidden>
              <div className="absolute left-0 top-1/2 h-[2px] w-full -translate-y-1/2 bg-gradient-to-r from-transparent via-[#f5c814] to-transparent shadow-[0_0_14px_rgba(245,200,20,0.9),0_0_34px_rgba(245,200,20,0.65)] xl:hidden" />
              <div className="absolute left-1/2 top-0 hidden h-full w-[2px] -translate-x-1/2 bg-gradient-to-b from-transparent via-[#f5c814] to-transparent shadow-[0_0_16px_rgba(245,200,20,0.95),0_0_40px_rgba(245,200,20,0.7)] xl:block" />
            </div>

            <div className="flex flex-col gap-3 overflow-visible">
              <div className={PLAYLIST_CATEGORY_HEADING_CLASS.columnHeadingSlot}>
                <div
                  className={cn(
                    PLAYLIST_CATEGORY_HEADING_CLASS.businessModels,
                    PLAYLIST_CATEGORY_HEADING_CLASS.columnSize,
                    "text-balance"
                  )}
                >
                  <span className={PLAYLIST_CATEGORY_HEADING_CLASS.twoLineStack}>
                    <span className={PLAYLIST_CATEGORY_HEADING_CLASS.twoLineLead}>
                      {STREAM_PLAYLIST_CATEGORY_HEADING_LINES.business_model[0]}
                    </span>
                    <span className={PLAYLIST_CATEGORY_HEADING_CLASS.twoLineTail}>
                      {STREAM_PLAYLIST_CATEGORY_HEADING_LINES.business_model[1]}
                    </span>
                  </span>
                </div>
              </div>
              <Level1CategoryUnlockAllButton
                category="business_model"
                alreadyUnlocked={modelsPackUnlocked}
                postAuthNext="/programs"
              />
              <div className="h-px w-full bg-gradient-to-r from-transparent via-cyan-300/90 to-transparent shadow-[0_0_14px_rgba(103,232,249,0.55)]" />
              <div className="grid grid-cols-1 items-stretch gap-4 overflow-visible min-[560px]:grid-cols-2 min-[560px]:gap-5 playlist-business-models-cards">
                {businessModelPlaylists.map((pl, j) => (
                  <div key={`models-slot-${pl.id}`} className="flex min-h-0 min-w-0 h-full w-full">
                    {renderPlaylistCard(pl, j + businessPsychologyPlaylists.length)}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}
