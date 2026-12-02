"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, X } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  MODULE_DEMO_LABEL,
  resolvePackDemoUrl,
  VIMEO_PACK_DEMO_LABEL,
} from "@/components/programs/packDemoLinks";
import { useModalScrollLock } from "@/hooks/useModalScrollLock";

type HlsConstructor = typeof import("hls.js").default;
type HlsInstance = InstanceType<HlsConstructor>;
type HlsModule = { default: HlsConstructor };

let hlsModulePromise: Promise<HlsModule> | null = null;

function loadHlsModule(): Promise<HlsModule> {
  if (!hlsModulePromise) {
    hlsModulePromise = import("hls.js") as Promise<HlsModule>;
  }
  return hlsModulePromise;
}

function isHlsDemoUrl(url: string): boolean {
  const clean = url.split("?")[0]?.toLowerCase() || "";
  return clean.endsWith(".m3u8");
}

type Props = {
  /** Pack or module plan slug (e.g. agentic_ai, agentic_ai_c14). */
  plan: string;
  className?: string;
  borderClassName?: string;
  /** Shorter label + sizing for module cards. */
  compact?: boolean;
  /** Hide entirely when no CDN URL (default true for less clutter). */
  hideWhenMissing?: boolean;
};

/**
 * Opens a lightweight player only after click.
 * Video src is set on open — never downloads on Programs first paint.
 * Supports public MP4 and HLS (.m3u8) demos on the CDN.
 */
export function PackDemoWatchButton({
  plan,
  className,
  borderClassName,
  compact = false,
  hideWhenMissing = true,
}: Props) {
  const titleId = useId();
  const demoUrl = resolvePackDemoUrl(plan);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<HlsInstance | null>(null);
  const label = compact ? MODULE_DEMO_LABEL : VIMEO_PACK_DEMO_LABEL;
  const hlsDemo = Boolean(demoUrl && isHlsDemoUrl(demoUrl));

  useEffect(() => setMounted(true), []);
  useModalScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open) setLoadError(false);
  }, [open]);

  const destroyHls = useCallback(() => {
    const hls = hlsRef.current;
    hlsRef.current = null;
    if (!hls) return;
    try {
      hls.destroy();
    } catch {
      // ignore
    }
  }, []);

  /**
   * Warm the CDN/TLS path before the modal <video> issues Range requests.
   * First in-page plays often hit ERR_CONNECTION_RESET on cdn.the-syndicate.com;
   * opening the same URL in a new tab "fixes" it by completing that handshake.
   * Uses a disposable <video> so we don't depend on CDN CORS for fetch().
   */
  const warmDemoUrl = useCallback(async (url: string) => {
    await new Promise<void>((resolve) => {
      const probe = document.createElement("video");
      probe.preload = "auto";
      probe.muted = true;
      probe.playsInline = true;
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        probe.removeAttribute("src");
        try {
          probe.load();
        } catch {
          // ignore
        }
        resolve();
      };
      probe.addEventListener("loadeddata", done, { once: true });
      probe.addEventListener("error", done, { once: true });
      window.setTimeout(done, 1800);
      probe.src = url;
    });
  }, []);

  const attachMp4 = useCallback((el: HTMLVideoElement, url: string) => {
    if (el.getAttribute("src") !== url) {
      el.src = url;
    }
    el.load();
    const playAttempt = el.play();
    if (playAttempt && typeof playAttempt.catch === "function") {
      playAttempt.catch(() => {
        // Autoplay may be blocked until user presses play — ignore.
      });
    }
  }, []);

  /** Attach media once the portal <video> exists (avoids blank player from null ref). */
  const bindVideoEl = useCallback(
    (el: HTMLVideoElement | null) => {
      videoRef.current = el;
      destroyHls();
      if (!el || !demoUrl || !open) return;

      setLoadError(false);

      if (!isHlsDemoUrl(demoUrl)) {
        void (async () => {
          await warmDemoUrl(demoUrl);
          if (videoRef.current !== el) return;
          attachMp4(el, demoUrl);
        })();
        return;
      }

      if (el.canPlayType("application/vnd.apple.mpegurl")) {
        el.src = demoUrl;
        el.load();
        return;
      }

      void loadHlsModule()
        .then((mod) => {
          if (videoRef.current !== el) return;
          const Hls = mod.default;
          if (!Hls.isSupported()) {
            el.src = demoUrl;
            el.load();
            return;
          }
          const hls = new Hls({ enableWorker: true });
          hlsRef.current = hls;
          hls.on(Hls.Events.ERROR, (_event, data) => {
            if (data?.fatal) setLoadError(true);
          });
          hls.loadSource(demoUrl);
          hls.attachMedia(el);
        })
        .catch(() => setLoadError(true));
    },
    [attachMp4, demoUrl, destroyHls, open, warmDemoUrl],
  );

  useEffect(() => () => destroyHls(), [destroyHls]);

  const onOpen = useCallback(() => {
    if (!demoUrl) return;
    setLoadError(false);
    // Kick CDN warm in parallel with opening the modal.
    if (!isHlsDemoUrl(demoUrl)) void warmDemoUrl(demoUrl);
    setOpen(true);
  }, [demoUrl, warmDemoUrl]);

  const onVideoError = useCallback(() => {
    const el = videoRef.current;
    if (!el || !demoUrl || isHlsDemoUrl(demoUrl)) {
      setLoadError(true);
      return;
    }
    // One automatic retry after a short pause (covers first-hit connection resets).
    const retries = Number(el.dataset.demoRetries || "0");
    if (retries >= 1) {
      setLoadError(true);
      return;
    }
    el.dataset.demoRetries = String(retries + 1);
    window.setTimeout(() => {
      if (videoRef.current !== el) return;
      void warmDemoUrl(demoUrl).finally(() => {
        if (videoRef.current !== el) return;
        attachMp4(el, demoUrl);
      });
    }, 400);
  }, [attachMp4, demoUrl, warmDemoUrl]);

  if (!demoUrl && hideWhenMissing) return null;

  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        disabled={!demoUrl}
        title={demoUrl ? label : "Demo video coming soon"}
        aria-label={demoUrl ? label : "Demo video coming soon"}
        className={cn(
          "inline-flex w-full max-w-full items-center justify-center gap-2 rounded-xl border-2",
          "font-mono font-black uppercase text-white",
          compact
            ? "gap-1.5 px-1.5 py-1.5 text-[9px] tracking-[0.09em] sm:text-[10px]"
            : "w-fit gap-2 px-4 py-2.5 text-[11px] tracking-[0.14em] sm:text-[12px]",
          "border-white/35 bg-white/5",
          demoUrl
            ? "cursor-pointer transition hover:border-white/55 hover:bg-white/10"
            : "cursor-default opacity-70",
          borderClassName,
          className,
        )}
      >
        {label}
        <ExternalLink
          className={cn("shrink-0 opacity-80", compact ? "h-3 w-3" : "h-3.5 w-3.5")}
          aria-hidden
        />
      </button>

      {mounted && open && demoUrl
        ? createPortal(
            <div
              className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-4 backdrop-blur-[2px]"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              onClick={() => setOpen(false)}
            >
              <div
                className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-white/20 bg-black shadow-[0_0_48px_rgba(0,0,0,0.65)]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
                  <p
                    id={titleId}
                    className="font-mono text-[11px] font-black uppercase tracking-[0.14em] text-white/85"
                  >
                    {label}
                  </p>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 text-white/80 hover:border-white/45 hover:text-white"
                    aria-label="Close demo video"
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                <div className="relative aspect-video w-full bg-black">
                  <video
                    ref={bindVideoEl}
                    key={demoUrl}
                    controls
                    playsInline
                    preload="auto"
                    // MP4 src attached after CDN warm in bindVideoEl (avoids first-hit resets).
                    className="h-full w-full"
                    onError={onVideoError}
                  />
                  {loadError ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 px-4 text-center">
                      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-white/80">
                        Demo failed to load
                      </p>
                      <a
                        href={demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-white/35 bg-white/10 px-3 py-2 font-mono text-[11px] font-black uppercase tracking-[0.12em] text-white hover:border-white/55"
                      >
                        Open demo video
                        <ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden />
                      </a>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
