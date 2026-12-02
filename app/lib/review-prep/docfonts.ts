// LAW-I18N-1201 — 문서(Word·PDF) 글꼴 묶음. 한국어 제출본은 LawDoc Myeongjo(나눔명조) 하나,
// 번역본(확인용)은 그 언어 글꼴 + 한글(서류 한국어 명칭 병기)용 LawDoc Myeongjo.
// 글자마다 cmap 을 보고 '그 글자를 가진 첫 글꼴'로 나눠 쓴다(빈 네모·물음표 방지).
//  · LawDoc Serif(라틴·베트남어 성조 1E00–1EFF): Noto Serif 400 서브셋
//  · LawDoc Serif SC: Noto Serif SC 400 — GB2312 전체 한자 / LawDoc Serif JP: Noto Serif JP 400 — JIS X 0208 전체
//  (모두 SIL OFL 1.1, public/review-prep/fonts/OFL-*.txt)
import type { Lang } from "./i18n";

export type DocFont = { name: string; url: string };
export const F_KO: DocFont = { name: "LawDoc Myeongjo", url: "/review-prep/fonts/lawdoc-myeongjo-regular.ttf" };
const F_LATIN: DocFont = { name: "LawDoc Serif", url: "/review-prep/fonts/lawdoc-latin-regular.ttf" };
const F_SC: DocFont = { name: "LawDoc Serif SC", url: "/review-prep/fonts/lawdoc-sc-regular.ttf" };
const F_JP: DocFont = { name: "LawDoc Serif JP", url: "/review-prep/fonts/lawdoc-jp-regular.ttf" };

/** 글꼴 순서 — 앞에 있는 글꼴이 우선 */
export const chainFor = (l: Lang = "ko"): DocFont[] =>
  l === "ko" ? [F_KO] : l === "zh" ? [F_SC, F_KO, F_LATIN] : l === "ja" ? [F_JP, F_KO, F_LATIN] : [F_LATIN, F_KO];

const cache = new Map<string, Promise<Uint8Array>>();
export function loadFontBytes(url: string): Promise<Uint8Array> {
  let p = cache.get(url);
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error("font " + r.status);
      return r.arrayBuffer().then((b) => new Uint8Array(b));
    });
    cache.set(url, p);
    p.catch(() => cache.delete(url));
  }
  return p;
}

/** TrueType cmap(형식 4·12) 에서 가진 글자 집합 */
export function cmapSet(b: Uint8Array): Set<number> {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const n = dv.getUint16(4);
  let cmap = 0;
  for (let i = 0; i < n; i++) {
    const r = 12 + i * 16;
    if (String.fromCharCode(b[r], b[r + 1], b[r + 2], b[r + 3]) === "cmap") cmap = dv.getUint32(r + 8);
  }
  const out = new Set<number>();
  if (!cmap) return out;
  const nt = dv.getUint16(cmap + 2);
  let best = -1, bestFmt = 0;
  for (let i = 0; i < nt; i++) {
    const pid = dv.getUint16(cmap + 4 + i * 8), eid = dv.getUint16(cmap + 6 + i * 8), off = dv.getUint32(cmap + 8 + i * 8);
    const fmt = dv.getUint16(cmap + off);
    if ((pid === 3 && (eid === 1 || eid === 10)) || pid === 0) {
      if (fmt === 12 && bestFmt !== 12) { best = cmap + off; bestFmt = 12; }
      else if (fmt === 4 && !bestFmt) { best = cmap + off; bestFmt = 4; }
    }
  }
  if (best < 0) return out;
  if (bestFmt === 12) {
    const groups = dv.getUint32(best + 12);
    for (let g = 0; g < groups; g++) {
      const s = dv.getUint32(best + 16 + g * 12), e = dv.getUint32(best + 20 + g * 12);
      for (let c = s; c <= e; c++) out.add(c);
    }
  } else {
    const segX2 = dv.getUint16(best + 6);
    const ends = best + 14, starts = ends + segX2 + 2;
    for (let i = 0; i < segX2 / 2; i++) {
      const e = dv.getUint16(ends + i * 2), s = dv.getUint16(starts + i * 2);
      if (s === 0xffff) continue;
      for (let c = s; c <= e; c++) out.add(c);
    }
  }
  return out;
}

export type LoadedFont = DocFont & { bytes: Uint8Array; cov: Set<number> };
export async function loadChain(l: Lang): Promise<LoadedFont[]> {
  const ch = chainFor(l);
  return Promise.all(ch.map(async (f) => { const bytes = await loadFontBytes(f.url); return { ...f, bytes, cov: cmapSet(bytes) }; }));
}

/** 글자마다 가진 글꼴로 나눈 조각 — 공백·줄바꿈은 앞 조각 글꼴을 따른다. 아무 글꼴에도 없으면 첫 글꼴. */
export function segment(text: string, fonts: { cov: Set<number> }[]): { text: string; f: number }[] {
  const out: { text: string; f: number }[] = [];
  let curF = -1, buf = "";
  for (const ch of Array.from(text.normalize("NFC"))) {
    const cp = ch.codePointAt(0)!;
    let f: number;
    if (/\s/.test(ch) && curF >= 0) f = curF;
    else { f = fonts.findIndex((x) => x.cov.has(cp)); if (f < 0) f = 0; }
    if (f !== curF && buf) { out.push({ text: buf, f: curF }); buf = ""; }
    curF = f; buf += ch;
  }
  if (buf) out.push({ text: buf, f: Math.max(0, curF) });
  return out;
}
/** 어느 글꼴에도 없는 글자(검증용) */
export function missingChars(text: string, fonts: { cov: Set<number> }[]): string[] {
  const s = new Set<string>();
  for (const ch of Array.from(text)) if (!/\s/.test(ch) && !fonts.some((f) => f.cov.has(ch.codePointAt(0)!))) s.add(ch);
  return [...s];
}
