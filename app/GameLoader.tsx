"use client";

import { useEffect } from "react";

import { SCRIPTS } from "./game/scripts";

declare global {
  interface Window {
    __JEKETI_BOOTED?: boolean;
  }
}

function loadScript(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `/game-scripts/${name}?v=75`;
    s.async = false;
    s.dataset.jeketi = name;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load /game-scripts/${name}`));
    document.body.appendChild(s);
  });
}

export default function GameLoader() {
  useEffect(() => {
    // The engine attaches to the DOM once; never boot it twice.
    if (window.__JEKETI_BOOTED) return;
    window.__JEKETI_BOOTED = true;

    (async () => {
      for (const name of SCRIPTS) {
        try {
          await loadScript(name);
        } catch (err) {
          console.error(err);
          if (name === "legacy/game") return;
        }
      }
    })();
  }, []);

  return null;
}
