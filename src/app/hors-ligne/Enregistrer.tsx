"use client";

import { useEffect } from "react";

/** Enregistre le service worker (app installable + page hors ligne), en production seulement. */
export function EnregistrerServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
