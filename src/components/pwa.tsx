"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  getInstallStatus,
  getServerInstallStatus,
  promptInstall,
  subscribeInstall,
} from "@/lib/pwa-install";

/** Registers the service worker (production only, so `next dev` isn't cached). */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        /* unsupported context (e.g. http on a non-localhost host) */
      });
    };
    if (document.readyState === "complete") {
      register();
      return;
    }
    window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}

/** "Install app" button. Hidden when already installed or not installable. */
export function InstallButton() {
  const status = useSyncExternalStore(subscribeInstall, getInstallStatus, getServerInstallStatus);
  const [showIosHelp, setShowIosHelp] = useState(false);

  if (status === "unavailable" || status === "installed") return null;

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={() => {
          if (status === "prompt") void promptInstall();
          else setShowIosHelp((value) => !value);
        }}
        className="inline-flex items-center gap-2 rounded-full border border-amber bg-amber/10 px-3.5 py-1.5 font-mono text-[12.5px] text-amber transition-colors hover:bg-amber/20"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-[14px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
        </svg>
        অ্যাপ ইনস্টল করুন
      </button>
      {status === "ios" && showIosHelp ? (
        <p className="max-w-[280px] rounded-md border border-line bg-card px-3 py-2 text-right text-[13px] leading-relaxed text-dim">
          Safari-তে নিচের <b className="text-ink">Share</b> বাটন চাপুন, তারপর{" "}
          <b className="text-ink">Add to Home Screen</b> বেছে নিন।
        </p>
      ) : null}
    </div>
  );
}
