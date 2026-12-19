#!/usr/bin/env node
// LAW-SOON-1220(맥7 w20261220 FAIL) — 빌드 결과 HTML 에 영어 자리표시 "Content coming soon" 이 1건이라도 있으면 실패.
// 번역이 없을 때는 자리표시 대신 아무 문구도 내지 않는다(원고 app/lib/hub-i18n-1220.ts).
// 사용: node scripts/no-coming-soon-gate.mjs <폴더...>   (기본 .next/server/app)
import fs from "node:fs";
import path from "node:path";

const RE = /Content\s+coming\s+soon/i;
const roots = process.argv.slice(2);
if (roots.length === 0) roots.push(".next/server/app");
let scanned = 0;
const hits = [];
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(html|rsc|txt|xml)$/.test(e.name)) {
      scanned++;
      if (RE.test(fs.readFileSync(p, "utf8"))) hits.push(p);
    }
  }
}
for (const r of roots) {
  if (!fs.existsSync(r)) { console.error(`[no-coming-soon-gate] FAIL 폴더 없음: ${r}`); process.exit(1); }
  walk(r);
}
if (scanned === 0) { console.error("[no-coming-soon-gate] FAIL 검사한 파일 0"); process.exit(1); }
if (hits.length) {
  console.error(`[no-coming-soon-gate] FAIL "Content coming soon" ${hits.length}건:`);
  for (const h of hits) console.error("  " + h);
  process.exit(1);
}
console.log(`[no-coming-soon-gate] PASS ${scanned}개 파일, 0건`);
