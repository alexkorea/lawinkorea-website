#!/usr/bin/env node
/**
 * LAW-PAGES-1207 — /{locale}/entry-ban-periods · /{locale}/visa-issuance-restrictions og:image 10장(1200×630).
 * build-fines-og.mjs 와 같은 틀. 데이터는 app/lib/restrictions/*.ts 에서 읽는다.
 *   node --no-warnings --experimental-strip-types scripts/build-restrictions-og.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire("/Users/mac4/sites/f4visa-website/alexkorea-f4visa-website-d4e76f6/");
const puppeteer = require("puppeteer-core");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public/og");
const LOCALES = ["ko", "en", "ja", "zh", "vi"];
const KICKER = { ko: "LAW IN KOREA · 출입국", en: "LAW IN KOREA · IMMIGRATION", ja: "LAW IN KOREA · 出入国", zh: "LAW IN KOREA · 出入境", vi: "LAW IN KOREA · XUẤT NHẬP CẢNH" };

const eb = await import(path.join(ROOT, "app/lib/restrictions/entry-ban.ts"));
const vl = await import(path.join(ROOT, "app/lib/restrictions/visa-limit.ts"));
const count = (s) => s.reduce((n, x) => n + x.items.length, 0);
const PAGES = [
  { slug: "entry-ban-periods", ui: eb.EB_UI, n: count(eb.EB_SECTIONS) },
  { slug: "visa-issuance-restrictions", ui: vl.VL_UI, n: count(vl.VL_SECTIONS.filter((s) => s.id !== "permits")) },
];

const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
function html(p, l) {
  const [main, sub] = p.ui.h1[l].split(" — ");
  return `<!doctype html><html lang="${l}"><meta charset="utf-8"><style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{width:1200px;height:630px;background:linear-gradient(135deg,#001F3F 0%,#0a2a52 58%,#0056B3 100%);color:#fff;
       font-family:${l === "vi" || l === "en" ? '"Helvetica Neue",Arial,' : ""}"Apple SD Gothic Neo","Hiragino Sans","PingFang SC","Helvetica Neue",Arial,sans-serif;padding:72px 80px;display:flex;flex-direction:column;justify-content:space-between}
  .kicker{font-size:22px;letter-spacing:.14em;color:#82d3de;font-weight:700}
  h1{font-size:${l === "vi" || l === "en" ? 60 : 68}px;line-height:1.2;font-weight:800;max-width:1040px}
  .sub{margin-top:18px;font-size:${l === "vi" || l === "en" ? 30 : 34}px;line-height:1.35;color:rgba(255,255,255,.9);max-width:1040px}
  .sum{display:inline-block;font-size:28px;font-weight:700;color:#001F3F;background:#82d3de;padding:10px 22px;border-radius:999px}
  .rule{height:6px;width:120px;background:#82d3de;border-radius:3px;margin-bottom:26px}
  </style><body>
  <div><div class="rule"></div><div class="kicker">${KICKER[l]}</div></div>
  <div><h1>${esc(main)}</h1>${sub ? `<div class="sub">${esc(sub)}</div>` : ""}</div>
  <div><span class="sum">${esc(p.ui.summary[l].replace("{n}", String(p.n)))}</span></div>
  </body></html>`;
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--no-sandbox"] });
fs.mkdirSync(OUT, { recursive: true });
for (const p of PAGES) for (const l of LOCALES) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
  await page.setContent(html(p, l), { waitUntil: "load" });
  const over = await page.evaluate(() => document.body.scrollHeight > 630 || document.body.scrollWidth > 1200);
  const file = path.join(OUT, `${p.slug}-${l}.png`);
  await page.screenshot({ path: file, type: "png" });
  await page.close();
  console.log(`${path.relative(ROOT, file)}  ${(fs.statSync(file).size / 1024).toFixed(0)} KB${over ? "  ⚠ OVERFLOW" : ""}`);
}
await browser.close();
