// Usage: node scripts/clone/crawl.mjs <url> <out-dir> [--max-pages=300] [--max-posts=10] [--max-products=10]
// Same-origin BFS crawl that saves raw HTML for extraction. Post/product URLs are capped
// (default 10 each) using the URL patterns passed in --post-pattern / --product-pattern (regex).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const [start, out, ...flags] = process.argv.slice(2);
if (!start || !out) throw new Error("usage: crawl.mjs <url> <out-dir> [flags]");
const opt = Object.fromEntries(flags.map((f) => f.replace(/^--/, "").split("=")));
const maxPages = +(opt["max-pages"] ?? 300);
const caps = [
  [opt["post-pattern"] && new RegExp(opt["post-pattern"]), +(opt["max-posts"] ?? 10)],
  [opt["product-pattern"] && new RegExp(opt["product-pattern"]), +(opt["max-products"] ?? 10)],
].map(([re, max]) => ({ re, max, n: 0 }));
const origin = new URL(start).origin;
const SKIP = /\.(jpe?g|png|gif|webp|svg|pdf|zip|mp4|css|js|xml|ico)$|\/(cart|checkout|account|login|wp-admin|feed)\b/i;

await mkdir(out, { recursive: true });
const seen = new Set();
const queue = [new URL(start).pathname];
while (queue.length && seen.size < maxPages) {
  const p = queue.shift();
  if (seen.has(p)) continue;
  const cap = caps.find((c) => c.re?.test(p));
  if (cap && cap.n >= cap.max) continue;
  seen.add(p);
  let html;
  try {
    const res = await fetch(origin + p, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok || !res.headers.get("content-type")?.includes("html")) continue;
    html = await res.text();
  } catch (e) { console.warn("ERR", p, e.message); continue; }
  if (cap) cap.n++;
  const file = p === "/" ? "index.html" : p.replace(/^\/|\/$/g, "").replaceAll("/", "__") || "index";
  await writeFile(path.join(out, file.endsWith(".html") ? file : `${file}.html`), html);
  console.log(p);
  for (const [, href] of html.matchAll(/href=["']([^"'#]+)["']/g)) {
    let u;
    try { u = new URL(href, origin + p); } catch { continue; }
    if (u.origin !== origin || SKIP.test(u.pathname) || u.search) continue;
    if (!seen.has(u.pathname)) queue.push(u.pathname);
  }
}
console.log(`${seen.size} pages -> ${out}`);
