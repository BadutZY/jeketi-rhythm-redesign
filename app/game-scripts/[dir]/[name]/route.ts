// Menyajikan script mesin game dari app/game/** (bukan dari public/).
// Dibuat statis saat build: file dibaca satu kali lalu dikirim sebagai JavaScript biasa,
// jadi script tetap berjalan sebagai "classic script" (const/let global dipakai bersama).
import { readFileSync } from "node:fs";
import path from "node:path";
import { SCRIPTS } from "../../../game/scripts";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return SCRIPTS.map((id) => {
    const [dir, name] = id.split("/");
    return { dir, name };
  });
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ dir: string; name: string }> }
) {
  const { dir, name } = await params;
  const id = `${dir}/${name}`;
  if (!(SCRIPTS as readonly string[]).includes(id)) {
    return new Response("Not found", { status: 404 });
  }
  const file = path.join(process.cwd(), "app", "game", dir, `${name}.js`);
  const body = readFileSync(file, "utf8");
  return new Response(body, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
