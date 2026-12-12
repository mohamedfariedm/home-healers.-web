"use client";

import { useEffect } from "react";
import GtmClickTracker from "@/components/GtmClickTracker";
import { ensureDataLayer } from "@/lib/gtm";

// Public tag ids (same as the current site); override via env per environment.
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || "GTM-TDDDW3G3";
const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "G-YXJBLQXP8R";
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID || "wc9sy4cx56";

function inject() {
  if (document.getElementById("gtm-script")) return;
  ensureDataLayer();

  const gtm = document.createElement("script");
  gtm.id = "gtm-script";
  gtm.async = true;
  gtm.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.appendChild(gtm);

  const ga = document.createElement("script");
  ga.id = "ga-gtag-js";
  ga.async = true;
  ga.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(ga);

  const cfg = document.createElement("script");
  cfg.id = "ga-gtag-config";
  cfg.text = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`;
  document.head.appendChild(cfg);

  // Clarity is the heaviest, least critical tag: stagger it behind GTM/GA.
  window.setTimeout(() => {
    if (document.getElementById("microsoft-clarity")) return;
    const c = document.createElement("script");
    c.id = "microsoft-clarity";
    c.async = true;
    c.text = `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${CLARITY_ID}");`;
    document.head.appendChild(c);
  }, 2500);
}

/** Production only; loads after the first real interaction (not scroll), or after 60s as a fallback. */
export default function AnalyticsScripts() {
  useEffect(() => {
    ensureDataLayer();
    if (process.env.NODE_ENV !== "production") return;

    let loaded = false;
    const load = () => {
      if (loaded) return;
      loaded = true;
      inject();
    };
    const events = ["pointerdown", "keydown", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, load, { once: true, passive: true }));
    const timer = window.setTimeout(load, 60_000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, load));
      window.clearTimeout(timer);
    };
  }, []);

  return <GtmClickTracker />;
}
