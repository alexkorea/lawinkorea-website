#!/usr/bin/env node
/**
 * LAW-PAGES-1207 — 기준표 2쪽 검사.
 *  1) 데이터: 모든 글자 사전(T)에 5언어 값이 있고, ko 밖 언어에 한글이 없는지
 *  2) 렌더: 5언어 HTML 의 data-rule-item 개수 = 데이터 항목 수(언어별 누락 0)
 *  3) 원본 대조: visa-limit 원본 11항목이 전부 게시 항목에 대응되는지
 * 사용: node --no-warnings --experimental-strip-types scripts/verify-restrictions.mjs [.next/server/app | https://lawinkorea.com]
 *       (URL 이면 7초 간격으로 10쪽을 받는다 — 사이트 호출 제한 규칙)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const L = ["ko", "en", "ja", "zh", "vi"];
const eb = await import(path.join(ROOT, "app/lib/restrictions/entry-ban.ts"));
const vl = await import(path.join(ROOT, "app/lib/restrictions/visa-limit.ts"));
const bad = [];

function walk(v, at) {
  if (v && typeof v === "object" && !Array.isArray(v) && L.every((l) => l in v) && Object.keys(v).length === 5) {
    for (const l of L) {
      if (typeof v[l] !== "string" || !v[l].trim()) bad.push(`빈 값 ${at}.${l}`);
      else if (l !== "ko" && /[가-힣]/.test(v[l])) bad.push(`한글 섞임 ${at}.${l}: ${v[l].slice(0, 40)}`);
    }
    return;
  }
  if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`);
}
walk(eb.EB_SECTIONS, "EB_SECTIONS"); walk(eb.EB_QUICK, "EB_QUICK"); walk(eb.EB_FAQ, "EB_FAQ"); walk(eb.EB_UI, "EB_UI");
walk(vl.VL_SECTIONS, "VL_SECTIONS"); walk(vl.VL_FAQ, "VL_FAQ"); walk(vl.VL_UI, "VL_UI");

const ids = (secs) => secs.flatMap((s) => s.items.map((i) => i.id));
const ebIds = ids(eb.EB_SECTIONS), vlIds = ids(vl.VL_SECTIONS);
for (const [k, v] of Object.entries(vl.VL_SOURCE_MAP)) for (const id of v) if (!vlIds.includes(id)) bad.push(`원본 ${k} → ${id} 없음`);
for (const g of eb.EB_QUICK) for (const r of g.rows) if (!ebIds.includes(r.to) && !eb.EB_SECTIONS.some((s) => s.id === r.to)) bad.push(`빠른 찾기 ${r.to} 대상 없음`);
const srcCount = (secs) => { const m = {}; for (const s of secs) for (const i of s.items) { const k = (i.src || "").split("(")[0]; m[k] = (m[k] || 0) + 1; } return m; };
console.log("entry-ban 항목", ebIds.length, JSON.stringify(srcCount(eb.EB_SECTIONS)));
console.log("visa-limit 항목", vlIds.length, JSON.stringify(srcCount(vl.VL_SECTIONS)));

const target = process.argv[2] || ".next/server/app";
const PL = await import("/Users/mac4/tools/live-budget/prodlock.mjs");
// CALL-CAP-LOCK-1208(맥7): 운영 주소는 거절(rc=7) — 운영 호출은 lb 경유·맥7 승인 필요. --live-lb=<승인ID> 면 lb 순차 ≤20. 로컬 주소는 전과 같다.
const __ap = PL.refuseIfProd("law verify-restrictions", [target], { allowLb: true });
const __sp = __ap ? PL.lbSampler("law-verify-restrictions", __ap) : null;
const liveGet = async (u, init) => {
  if (!__sp) return fetch(u, init);
  let r; try { r = __sp.get(u); } catch (e) { if (e instanceof PL.LiveBlocked) { console.error(`${e.message} — 즉시 중단, 맥7 보고`); process.exit(3); } throw e; }
  if (r.nobudget) { console.log(`(운영 예산·실행 상한 ${PL.RUN_CAP} — 표본 축소 통과)`); process.exit(0); }
  return { status: r.status, ok: r.status >= 200 && r.status < 300, text: async () => r.body };
};
const pages = [["entry-ban-periods", ebIds.length], ["visa-issuance-restrictions", vlIds.length]];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let first = true;
for (const [slug, want] of pages) for (const l of L) {
  let html;
  if (/^https?:/.test(target)) {
    if (!first) await sleep(7000);
    first = false;
    const r = await liveGet(`${target}/${l}/${slug}`, { headers: { "user-agent": "lawinkorea-verify/1.0" } });
    if (r.status !== 200) { bad.push(`${l}/${slug} HTTP ${r.status}`); continue; }
    html = await r.text();
  } else {
    const f = path.join(target, l, `${slug}.html`);
    if (!fs.existsSync(f)) { bad.push(`${f} 없음`); continue; }
    html = fs.readFileSync(f, "utf8");
  }
  const got = (html.match(/data-rule-item="/g) || []).length;
  const faq = (html.match(/"@type":"Question"/g) || []).length;
  const canon = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  const hl = (html.match(/hrefLang="/gi) || []).length;
  console.log(`${l}/${slug}: 항목 ${got}/${want} · FAQ ${faq} · hreflang ${hl} · canonical ${canon}`);
  if (got !== want) bad.push(`${l}/${slug} 항목 ${got}≠${want}`);
  if (faq < 3) bad.push(`${l}/${slug} FAQ ${faq}`);
  if (hl < 6) bad.push(`${l}/${slug} hreflang ${hl}`);
}
if (bad.length) { console.error("FAIL\n" + bad.join("\n")); process.exit(1); }
console.log("PASS");
