"use client";

import { useEffect } from "react";

import { SCRIPT_BUNDLES, SCRIPT_VERSION } from "../game/manifest";

declare global {
  interface Window {
    __JEKETI_BOOTED?: boolean;
  }
}

function loadBundle(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `/game-scripts/${name}?v=${SCRIPT_VERSION}`;
    script.async = false;
    script.dataset.jeketi = name;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load /game-scripts/${name}`));
    document.body.appendChild(script);
  });
}

/** Memuat bundle script game satu per satu sesuai app/game/manifest.ts. */
export default function GameLoader() {
  useEffect(() => {
    // Mesin game menempel ke DOM sekali saja; jangan pernah boot dua kali.
    if (window.__JEKETI_BOOTED) return;
    window.__JEKETI_BOOTED = true;

    (async () => {
      for (const bundle of SCRIPT_BUNDLES) {
        try {
          await loadBundle(bundle.name);
        } catch (err) {
          console.error(err);
          if (bundle.critical) return;
        }
      }
    })();
  }, []);

  return null;
}
