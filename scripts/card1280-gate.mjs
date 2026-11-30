#!/usr/bin/env node
// LAW-IMG-1130(맥7 2026-11-30) — 블로그 목록 카드 1280w 판 회귀 게이트.
// 11-25~11-29 일일 발행 글은 run.mjs 가 render-card-1280 을 돌리지 않아 800px 카드만 나가 모바일(필요 918px)에서 흐렸다.
// 검사: public/og/index.json 에서 -card.png 가 있는 블로그 키마다
//   ① <key>-card-1280.webp 존재 ② 1280×720 ③ index card1280 = 파일 sha256 앞 8자(사이트 ?v= 와 일치)
// 예외는 scripts/card1280-pending.json 의 keys(승인 대기 — 사유 note). 예외 키가 이미 통과하면 목록에서 빼라고 실패시킨다.
//   node scripts/card1280-gate.mjs            (prebuild)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const OG = path.join(ROOT, "public/og");
const index = JSON.parse(fs.readFileSync(path.join(OG, "index.json"), "utf8")).items || {};
const pendingFile = path.join(ROOT, "scripts/card1280-pending.json");
const pending = new Set(fs.existsSync(pendingFile) ? JSON.parse(fs.readFileSync(pendingFile, "utf8")).keys || [] : []);

function webpSize(buf) {
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return null;
  const fmt = buf.toString("ascii", 12, 16);
  if (fmt === "VP8X") return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
  if (fmt === "VP8 ") return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  if (fmt === "VP8L") { const b = buf.readUInt32LE(21); return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 }; }
  return null;
}

const fails = [];
let ok = 0, skipped = 0;
for (const [key, rec] of Object.entries(index)) {
  const [locale, slug] = key.split("/");
  if (!slug || !fs.existsSync(path.join(OG, `${key}-card.png`))) continue;
  if (!fs.existsSync(path.join(ROOT, "content", locale, `${slug}.md`))) continue; // 블로그 글 카드만
  const f = path.join(OG, `${key}-card-1280.webp`);
  const errs = [];
  if (!fs.existsSync(f)) errs.push("1280 webp 없음");
  else {
    const buf = fs.readFileSync(f);
    const s = webpSize(buf);
    if (!s || s.w !== 1280 || s.h !== 720) errs.push(`크기 ${s ? `${s.w}×${s.h}` : "판독 실패"}`);
    const h8 = crypto.createHash("sha256").update(buf).digest("hex").slice(0, 8);
    if (rec.card1280 !== h8) errs.push(`index card1280=${rec.card1280 || "없음"} ≠ 파일 ${h8}`);
  }
  if (pending.has(key)) {
    if (errs.length) { skipped++; continue; }
    fails.push(`${key}: 예외 목록에 있지만 이미 통과 — card1280-pending.json 에서 뺄 것`);
    continue;
  }
  if (errs.length) fails.push(`${key}: ${errs.join(", ")}`);
  else ok++;
}
if (fails.length) {
  console.error(`[card1280-gate] FAIL ${fails.length}건 — ~/tools/og-pipeline/render-card-1280.mjs 로 만들 것`);
  for (const x of fails) console.error("  ✗ " + x);
  process.exit(1);
}
console.log(`[card1280-gate] PASS 카드 ${ok}장 1280w 정상${skipped ? `, 승인 대기 예외 ${skipped}장` : ""}`);
