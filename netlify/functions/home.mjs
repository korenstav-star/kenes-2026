// "At home" notes for the Netlify site: one blob per day+field, e.g. "8-kids".
import { getStore } from "@netlify/blobs";

const KEY = /^(8|9|10|11|12)-(kids|food|yaniv)$/;

export default async (req) => {
  const store = getStore({ name: "home", consistency: "strong" });
  if (req.method === "GET") {
    const { blobs } = await store.list();
    const out = {};
    await Promise.all(blobs.filter((b) => KEY.test(b.key)).map(async (b) => {
      const v = await store.get(b.key, { type: "json" });
      if (v) out[b.key] = v.value;
    }));
    return Response.json(out, { headers: { "cache-control": "no-store" } });
  }
  if (req.method === "POST") {
    let body;
    try { body = await req.json(); } catch { return new Response("Invalid JSON", { status: 400 }); }
    const key = String(body.key || "");
    if (!KEY.test(key)) return new Response("Unknown field", { status: 400 });
    const value = String(body.value || "").slice(0, 2000);
    await store.setJSON(key, { value, at: new Date().toISOString() });
    return Response.json({ ok: true });
  }
  return new Response("Method not allowed", { status: 405 });
};

export const config = { path: "/api/home" };
