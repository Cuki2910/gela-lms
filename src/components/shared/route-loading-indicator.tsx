"use client";

import { LoaderCircle } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const MINIMUM_VISIBLE_MS = 250;

export function RouteLoadingIndicator() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const [isLoading, setIsLoading] = useState(false);
  const startedAt = useRef(0);
  const activeRoute = useRef(routeKey);

  const start = useCallback(() => {
    startedAt.current = Date.now();
    setIsLoading(true);
  }, []);

  const finish = useCallback(() => {
    const wait = Math.max(0, MINIMUM_VISIBLE_MS - (Date.now() - startedAt.current));
    window.setTimeout(() => setIsLoading(false), wait);
  }, []);

  useEffect(() => {
    if (activeRoute.current === routeKey) return;
    activeRoute.current = routeKey;
    finish();
  }, [finish, routeKey]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target || link.hasAttribute("download")) return;

      const url = new URL(link.href, window.location.href);
      const isSameDocument = url.pathname === window.location.pathname && url.search === window.location.search && Boolean(url.hash);
      if (url.origin === window.location.origin && !isSameDocument) start();
    };

    const onSubmit = (event: SubmitEvent) => {
      const form = event.target as HTMLFormElement | null;
      if (form && !form.hasAttribute("data-skip-loading")) start();
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, [start]);

  useEffect(() => {
    if (!isLoading) return;

    // Server actions without redirects update the RSC payload in place.
    const observer = new MutationObserver((mutations) => {
      const changedAppContent = mutations.some((mutation) => {
        const target = mutation.target instanceof Element ? mutation.target : null;
        return !target?.closest("[data-route-loading]");
      });
      if (changedAppContent) finish();
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [finish, isLoading]);

  if (!isLoading) return null;

  return (
    <div data-route-loading className="pointer-events-none fixed inset-x-0 top-0 z-[100]" role="status" aria-live="polite">
      <div className="h-1 origin-left animate-[gela-loading_1.2s_ease-in-out_infinite] bg-gela-green shadow-[0_1px_10px_rgba(114,191,68,0.8)]" />
      <div className="absolute right-4 top-3 flex items-center gap-2 rounded-full bg-slate-900/90 px-3 py-2 text-xs font-black text-white shadow-lg backdrop-blur">
        <LoaderCircle aria-hidden="true" className="h-3.5 w-3.5 animate-spin text-gela-green" />
        Dang tai...
      </div>
    </div>
  );
}
