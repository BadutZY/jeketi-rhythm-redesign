// Trusted server clock used by app/game/legacy/clock.js (daily reset at 00:00 WIB).
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    { t: Date.now() },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
