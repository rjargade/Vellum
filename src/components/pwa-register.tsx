"use client";

import * as React from "react";
import { initOnlineSyncListener, flushOfflineQueue } from "@/lib/offline-queue";

export function PwaRegister() {
  React.useEffect(() => {
    // 1. Register Service Worker
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      process.env.NODE_ENV === "production"
    ) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          console.log("[PWA] Service Worker registered with scope:", reg.scope);
        })
        .catch((err) => {
          console.warn("[PWA] Service Worker registration failed:", err);
        });
    }

    // 2. Initialize offline queue online sync listener
    const cleanup = initOnlineSyncListener((flushedCount) => {
      console.log(`[Offline Sync] Flushed ${flushedCount} pending offline entries.`);
    });

    // Also attempt an initial flush on startup
    flushOfflineQueue().catch(() => {});

    return () => cleanup();
  }, []);

  return null;
}
