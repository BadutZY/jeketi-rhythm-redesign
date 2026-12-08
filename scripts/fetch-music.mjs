// Downloads the song file into public/music (run once: npm run fetch:music).
// Uses the URL you provided. Replace it with your own hosting if you prefer.
import { mkdir, writeFile } from "node:fs/promises";

const FILES = [
  { url: "https://jeketi-rhythm.web.id/music/12_seconds.ogg", out: "public/music/12_seconds.ogg" },
];

for (const f of FILES) {
  const res = await fetch(f.url);
  if (!res.ok) {
    console.error(`Failed (${res.status}): ${f.url}`);
    process.exitCode = 1;
    continue;
  }
  await mkdir(f.out.split("/").slice(0, -1).join("/"), { recursive: true });
  await writeFile(f.out, Buffer.from(await res.arrayBuffer()));
  console.log("saved", f.out);
}
