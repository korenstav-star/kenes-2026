// Comments for the Netlify version of the site, stored in Netlify Blobs.
// One blob per comment (no read-modify-write), newest first on GET.
import { getStore } from "@netlify/blobs";

export default async (req) => {
  const store = getStore({ name: "comments", consistency: "strong" });
  if (req.method === "GET") {
    const { blobs } = await store.list({ prefix: "c/" });
    const keys = blobs.map((b) => b.key).sort().reverse().slice(0, 200);
    const items = (await Promise.all(keys.map((k) => store.get(k, { type: "json" })))).filter(Boolean);
    return Response.json(items, { headers: { "cache-control": "no-store" } });
  }
  if (req.method === "POST") {
    let body;
    try { body = await req.json(); } catch { return new Response("Invalid JSON", { status: 400 }); }
    if (body.website) return Response.json({ ok: true }); // honeypot for bots
    const name = String(body.name || "").trim().slice(0, 40);
    const text = String(body.text || "").trim().slice(0, 800);
    if (!name || !text) return new Response("Name and text are required", { status: 400 });
    const at = new Date().toISOString();
    const item = { name, text, at };
    await store.setJSON("c/" + at + "-" + crypto.randomUUID().slice(0, 8), item);
    return Response.json(item, { status: 201 });
  }
  return new Response("Method not allowed", { status: 405 });
};

export const config = { path: "/api/comments" };
