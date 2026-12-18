// Cloudflare Pages Function: /api/steam?q=game name
// Lets visitors search ANY game on the Steam store (discounted or not) from the Keys page.
// Free on Cloudflare Pages. Results are cached for 5 minutes.
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "public, max-age=300" } });

export async function onRequestGet({ request }) {
  const q = (new URL(request.url).searchParams.get("q") || "").trim().slice(0, 60);
  if (q.length < 2) return json({ items: [] });
  try {
    const r = await fetch(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(q)}&cc=us&l=english`, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; DeyyaPCGames/1.0)", accept: "application/json" },
      cf: { cacheTtl: 300, cacheEverything: true }
    });
    if (!r.ok) return json({ items: [], error: "steam " + r.status }, 502);
    const j = await r.json();
    const items = (j.items || []).filter(i => i && i.id && (!i.type || i.type === "app")).slice(0, 24).map(i => ({
      id: i.id,
      title: i.name,
      img: `https://cdn.cloudflare.steamstatic.com/steam/apps/${i.id}/header.jpg`,
      usd: i.price && i.price.final > 0 ? i.price.final / 100 : null,
      usdNormal: i.price && i.price.initial > 0 ? i.price.initial / 100 : null
    }));
    return json({ items });
  } catch (e) {
    return json({ items: [], error: "failed" }, 502);
  }
}
