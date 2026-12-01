// PDF 생성 — pdf-lib 1.17.1 + fontkit 1.1.1 (public/review-prep/vendor, 내려받기 누를 때만 로드).
// 한글 글꼴은 전체 내장(fontkit 부분 내장은 이 글꼴에서 글자가 빠진다 — 2026-12-01 실측). 굵은 글씨는 두 번 찍기.
// 줄바꿈·쪽 나눔을 직접 계산하고, 제목은 다음 줄과, 서명란은 통째로 같은 쪽에 둔다.
// LAW-I18N-1201: 번역본은 언어 글꼴 + 한글 글꼴을 글자마다 나눠 쓴다(docfonts.segment). Noto 글꼴은 부분 내장, 나눔명조는 전체 내장.
import type { Doc, Block } from "./doc-model";
import { loadChain, segment } from "./docfonts";

type PDFLibT = { PDFDocument: { create(): Promise<PdfDoc> }; rgb(r: number, g: number, b: number): unknown };
type PdfFont = { widthOfTextAtSize(t: string, s: number): number };
type PdfPage = { drawText(t: string, o: Record<string, unknown>): void; drawLine(o: Record<string, unknown>): void };
type PdfDoc = { registerFontkit(f: unknown): void; embedFont(b: Uint8Array, o: { subset: boolean }): Promise<PdfFont>; addPage(s: [number, number]): PdfPage; setTitle(t: string): void; setCreator(t: string): void; save(): Promise<Uint8Array> };

const VENDOR = ["/review-prep/vendor/pdf-lib-1.17.1.min.js", "/review-prep/vendor/fontkit-1.1.1.umd.min.js"];
function loadScript(src: string): Promise<void> {
  return new Promise((res, rej) => {
    if (document.querySelector(`script[data-rp="${src}"]`)) return res();
    const s = document.createElement("script");
    s.src = src; s.async = true; s.dataset.rp = src;
    s.onload = () => res(); s.onerror = () => { s.remove(); rej(new Error("load " + src)); };
    document.head.appendChild(s);
  });
}

const A4: [number, number] = [595.28, 841.89];
const M = { l: 62, r: 62, t: 70, b: 70 };

type MFont = { widthOfTextAtSize(t: string, s: number): number; draw(p: PdfPage, t: string, o: Record<string, unknown>): void };
function wrap(text: string, font: MFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    const tokens = para.split(/(\s+)/);
    for (const tok of tokens) {
      if (!tok) continue;
      const cand = line + tok;
      if (font.widthOfTextAtSize(cand, size) <= width) { line = cand; continue; }
      if (line.trim()) { out.push(line.trimEnd()); line = ""; }
      if (/^\s+$/.test(tok)) continue;
      // 한 낱말이 줄보다 길면 글자 단위로 자른다
      let chunk = "";
      for (const ch of Array.from(tok)) {
        if (font.widthOfTextAtSize(chunk + ch, size) > width && chunk) { out.push(chunk); chunk = ""; }
        chunk += ch;
      }
      line = chunk;
    }
    out.push(line.trimEnd());
  }
  return out;
}

export async function buildPdf(doc: Doc): Promise<Blob> {
  for (const s of VENDOR) await loadScript(s);
  const w = window as unknown as { PDFLib?: PDFLibT; fontkit?: unknown };
  if (!w.PDFLib || !w.fontkit) throw new Error("pdf-lib 로드 실패");
  const { PDFDocument, rgb } = w.PDFLib;
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(w.fontkit);
  pdf.setTitle(doc.title);
  pdf.setCreator("lawinkorea.com");
  const chain = await loadChain(doc.lang || "ko");
  const embedded: PdfFont[] = [];
  // fontkit 부분 내장은 CJK 글꼴(나눔명조·Noto Serif SC/JP)에서 글자가 빠진다(2026-12-01 실측 — 중국어 PDF 대부분 공백) → 라틴(LawDoc Serif)만 부분 내장
  for (const f of chain) embedded.push(await pdf.embedFont(f.bytes, { subset: f.name === "LawDoc Serif" }));
  // 여러 글꼴을 하나처럼 — 폭은 조각별 합, 그리기는 조각마다 x 를 옮겨 가며
  const font: MFont = {
    widthOfTextAtSize: (t, sz) => segment(t, chain).reduce((w, g) => w + embedded[g.f].widthOfTextAtSize(g.text, sz), 0),
    draw: (pg, t, o) => {
      let x = o.x as number;
      for (const g of segment(t, chain)) { pg.drawText(g.text, { ...o, x, font: embedded[g.f] }); x += embedded[g.f].widthOfTextAtSize(g.text, o.size as number); }
    },
  };
  const W = A4[0] - M.l - M.r;
  const black = rgb(0.08, 0.08, 0.1), gray = rgb(0.35, 0.35, 0.38), red = rgb(0.69, 0, 0.13);

  type Line = { text: string; size: number; bold?: boolean; color?: unknown; align?: "left" | "center" | "right"; indent?: number; gapBefore?: number };
  type Group = { lines: Line[]; keepWithNext?: boolean; keepTogether?: boolean };
  const groups: Group[] = [];
  const L = (text: string, size: number, o: Partial<Line> = {}) => wrap(text, font, size, W - (o.indent || 0)).map((t, i) => ({ text: t, size, ...o, gapBefore: i ? 0 : o.gapBefore || 0 }));
  if (doc.banner) groups.push({ lines: L(`【${doc.banner}】`, 10, { color: red, bold: true, gapBefore: 0 }) });
  if (doc.watermark) groups.push({ lines: L(`【${doc.watermark}】`, 9, { color: red, gapBefore: 0 }) });
  else if (doc.draft) groups.push({ lines: L("【초안】 제출 전 내용을 확인하고 최종본으로 다시 내려받으세요.", 9, { color: red, gapBefore: 0 }) });
  for (const b of doc.blocks as Block[]) {
    switch (b.t) {
      case "title": groups.push({ lines: L(b.text, 20, { bold: true, align: "center", gapBefore: 6 }), keepWithNext: true }); groups.push({ lines: [{ text: "", size: 10 }] }); break;
      case "to": groups.push({ lines: L(b.text, 12, { bold: true, gapBefore: 6 }) }); break;
      case "h": groups.push({ lines: L(b.text, 13, { bold: true, gapBefore: 14 }), keepWithNext: true }); break;
      case "p": groups.push({ lines: L(b.text, 11, { gapBefore: 4 }) }); break;
      case "kv": groups.push({ lines: L(`${b.k}: ${b.v}`, 11, { gapBefore: 2 }) }); break;
      case "note": groups.push({ lines: L(b.text, 9.5, { color: gray, gapBefore: 4, indent: 8 }) }); break;
      case "sign": groups.push({ lines: b.lines.flatMap((t, i) => L(t, 12, { align: "right", gapBefore: i ? 8 : 34 })), keepTogether: true }); break;
    }
  }
  const lh = (l: Line) => l.size * 1.65 + (l.gapBefore || 0);
  const gh = (g: Group) => g.lines.reduce((s, l) => s + lh(l), 0);

  let page = pdf.addPage(A4);
  const pages: PdfPage[] = [page];
  let y = A4[1] - M.t;
  const newPage = () => { page = pdf.addPage(A4); pages.push(page); y = A4[1] - M.t; };
  for (let gi = 0; gi < groups.length; gi++) {
    const g = groups[gi];
    // 제목은 다음 묶음 첫 2줄과 함께, 서명란은 통째로
    let need = g.keepTogether ? gh(g) : lh(g.lines[0]);
    if (g.keepWithNext && groups[gi + 1]) need = gh(g) + groups[gi + 1].lines.slice(0, 2).reduce((s, l) => s + lh(l), 0);
    if (y - need < M.b && y < A4[1] - M.t) newPage();
    for (const l of g.lines) {
      if (y - lh(l) < M.b) newPage();
      y -= lh(l);
      if (!l.text) continue;
      const tw = font.widthOfTextAtSize(l.text, l.size);
      const x = l.align === "center" ? (A4[0] - tw) / 2 : l.align === "right" ? A4[0] - M.r - tw : M.l + (l.indent || 0);
      const o = { x, y, size: l.size, color: l.color || black };
      font.draw(page, l.text, o);
      if (l.bold) font.draw(page, l.text, { ...o, x: x + 0.35 });
    }
  }
  pages.forEach((p, i) => {
    // LAW-PAY-1201 워터마크 — 모든 쪽에 비스듬히 3줄
    if (doc.watermark) {
      const wm = doc.watermark, sz = 30, light = rgb(0.85, 0.82, 0.84);
      const ww = font.widthOfTextAtSize(wm, sz);
      const deg = { type: "degrees", angle: 35 };
      for (const yy of [170, 420, 670]) font.draw(p, wm, { x: (A4[0] - ww * 0.82) / 2, y: yy - ww * 0.29, size: sz, color: light, rotate: deg, opacity: 0.55 });
    }
    // LAW-I18N-1201 확인용 번역본 — 모든 쪽 머리글
    if (doc.banner) { const bt = doc.banner, bw = font.widthOfTextAtSize(bt, 8.5); font.draw(p, bt, { x: (A4[0] - Math.min(bw, A4[0] - 40)) / 2, y: A4[1] - 34, size: 8.5, color: red }); }
    const t = `- ${i + 1} / ${pages.length} -`;
    font.draw(p, t, { x: (A4[0] - font.widthOfTextAtSize(t, 9)) / 2, y: 36, size: 9, color: gray });
  });
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}
