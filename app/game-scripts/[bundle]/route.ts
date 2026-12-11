// Menyajikan bundle script game dari app/game/** (bukan dari public/).
// Dibuat statis saat build: file sumber setiap bundle dibaca lalu digabung berurutan
// menjadi satu classic script, jadi const / let global tetap dipakai bersama.
import { readFileSync } from "node:fs";
import path from "node:path";

import { SCRIPT_BUNDLES, findBundle } from "../../game/manifest";

export const dynamic = "force-static";
export const dynamicParams = false;

const GAME_DIR = path.join(process.cwd(), "app", "game");

export function generateStaticParams() {
  return SCRIPT_BUNDLES.map((bundle) => ({ bundle: bundle.name }));
}

function readSource(file: string): string {
  const source = readFileSync(path.join(GAME_DIR, `${file}.js`), "utf8");
  // Penanda asal file memudahkan pelacakan error di DevTools.
  return `/* ---- app/game/${file}.js ---- */\n${source.trimEnd()}\n`;
}

export async function GET(_req: Request, { params }: { params: Promise<{ bundle: string }> }) {
  const { bundle: name } = await params;
  const bundle = findBundle(name);
  if (!bundle) {
    return new Response("Not found", { status: 404 });
  }
  // ";" di antara file mencegah dua file menyatu menjadi satu ekspresi (ASI).
  const body = bundle.files.map(readSource).join(";\n");
  return new Response(body, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
