// Usage: node scripts/clone/build.mjs  (reads .crawl/*.html, writes src/data/pages/*.json + public/assets)
// Localizes every theme asset (CSS/JS/images), converts raster images to WebP q80, points public
// libraries (bootstrap, boxicons, plyr, fancybox...) at their real CDN, swaps contact info for
// nadtech.app details and adds the NAD footer credit.
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ORIGIN = "https://luxury-fashion.mrweb.vn";
const SRC = ".crawl", OUT = "src/data/pages";
const RASTER = /\.(jpe?g|png|gif|bmp|ico)$/i;
const ASSET = /(?<=["'(\s,])(?:https?:\/\/luxury-fashion\.mrweb\.vn)?(\/(?:assets|_cdn)\/[^"'()\s,]+?)(?:\?[^"'()\s,]*)?(?=["')\s,])/g;
const CDN = /^\/assets\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com)\//;
const done = new Map();

const local = (p) =>
  CDN.test(p)
    ? p.replace(CDN, "https://$1/").replace("boxicons@latest", "boxicons@2.1.4")
    : p.replace("/assets/mrweb.dktcdn.net/", "/assets/cdn/").replace(/^\/_cdn\//, "/assets/cdn/").replace(RASTER, ".webp");

async function fetchAsset(p) {
  if (CDN.test(p) || done.has(p)) return;
  done.set(p, true);
  const res = await fetch(ORIGIN + p, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) return console.warn("skip", res.status, p);
  let buf = Buffer.from(await res.arrayBuffer());
  if (RASTER.test(p)) {
    try { buf = await sharp(buf, { animated: /\.gif$/i.test(p) }).webp({ quality: 80 }).toBuffer(); }
    catch (e) { console.warn("sharp", p, e.message); }
  } else if (/\.(css|js)$/i.test(p)) buf = Buffer.from(await rewrite(buf.toString("utf8")));
  const file = path.join("public", decodeURIComponent(local(p)));
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, buf);
}

async function rewrite(text) {
  for (const p of new Set([...text.matchAll(ASSET)].map((m) => m[1]))) await fetchAsset(p);
  return text.replace(ASSET, (_, p) => local(p));
}

// only 10 products are kept; links to the dropped ones go to the catalogue
const DROPPED = /href="\/(dam-(hooper|idyle|karly|glee|jim|song-azur|azur)-plt|ao-thun-(jonas-jumper|elix|telly-shit|vallea-moki))"/g;
const ADDR = "108%20Tr%E1%BA%A7n%20%C4%90%C3%ACnh%20Xu%2C%20C%E1%BA%A7u%20%C3%94ng%20L%C3%A3nh%2C%20H%E1%BB%93%20Ch%C3%AD%20Minh";

const contact = (h) =>
  h
    .replace(DROPPED, 'href="/collections/all"')
    .replace(/tel:0981427229/g, "tel:0859571638")
    .replace(/0981[ .]?427[ .]?229/g, "0859 571 638")
    .replace(/hello@mrweb\.vn/g, "nad.duyna@gmail.com")
    .replaceAll(ADDR, "TP.%20H%E1%BB%93%20Ch%C3%AD%20Minh")
    .replace(/108 Trần Đình Xu, Cầu Ông Lãnh, Hồ Chí Minh/g, "NAD Technologies, TP. Hồ Chí Minh")
    .replace(/href="[^"]*"(?=[^>]*>\s*<img[^>]*alt="Luxury Fashion - Facebook")/g, 'href="https://www.facebook.com/Saccapabha"')
    .replace(/href="[^"]*"(?=[^>]*>\s*<img[^>]*alt="Luxury Fashion - (Youtube|TikTok|Instagram)")/g, 'href="https://nadtech.app/"')
    .replace(/https?:\/\/(www\.)?(mrweb\.(vn|net)|f1genz\.com)\/?/g, "https://nadtech.app/")
    .replace(/>\s*MrWeb\.\s*<\/a>/, ">NAD Technologies.</a>")
    .replace(/<a[^>]*\/_ext\/off[^>]*>\s*Cung cấp bởi MrWeb\s*<\/a>|Powered by MrWeb/,
      '<br><span class="nad-credit">Design &amp; development by NAD</span>');

await mkdir(OUT, { recursive: true });
for (const f of (await readdir(SRC)).filter((f) => f.endsWith(".html"))) {
  let h = await readFile(path.join(SRC, f), "utf8");
  // drop host analytics, recaptcha and nuxt error-page css that only exist on the demo host
  h = h
    .replace(/<script[^>]*(stats\.min\.js|recaptcha\/api\.js)[^>]*><\/script>/g, "")
    .replace(/<link[^>]*\/_nuxt\/[^>]*>/g, "")
    .replace(/<\/head>/, '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css"></head>')
    .replace(/<\/body>/, '<script src="/demo-form.js" async></script></body>');
  h = contact(await rewrite(h));
  if (!h.includes("Design &amp; development by NAD")) console.warn("NO CREDIT", f);
  const route = f === "index.html" ? "/" : "/" + f.replace(/\.html$/, "").replaceAll("__", "/");
  const title = (h.match(/<title>([^<]*)<\/title>/) ?? [, ""])[1].trim();
  await writeFile(path.join(OUT, f.replace(/\.html$/, ".json")), JSON.stringify({ path: route, title, html: h }));
  console.log(route);
}
console.log(done.size, "assets");
