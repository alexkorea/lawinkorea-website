// LAW-UPLOAD-1201 — 한국어 OCR 의 숫자 오인식(2↔9, 3↔8) 보정.
//  kor+eng 로 읽은 글자에서 숫자 한 글자마다, 같은 자리(글자 상자 겹침)를 eng 만으로 읽은 숫자로 바꾼다.
//  한국어 모델은 한글이 정확하고, 영어 모델은 숫자가 정확하다(2026-12-01 시험 문서 실측).
type BBox = { x0: number; y0: number; x1: number; y1: number };
type Sym = { text: string; bbox: BBox };
type Word = { text: string; symbols?: Sym[] };
type Line = { words: Word[] };
type Para = { lines: Line[] };
export type Block = { paragraphs: Para[] };

function overlap(a: BBox, b: BBox) {
  const ix = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
  const iy = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const area = Math.max(1, (a.x1 - a.x0) * (a.y1 - a.y0));
  return (ix * iy) / area;
}

function symIndex(blocks: Block[] | null | undefined) {
  const out: Sym[] = [];
  for (const b of blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) for (const w of l.words || []) for (const s of w.symbols || []) if (/^[0-9A-Za-z]$/.test(s.text)) out.push(s);
  return out;
}
/** 숫자 기호 위치 색인(가로 띠로 나눠 빠르게 찾기) */
function digitIndex(blocks: Block[] | null | undefined) {
  const out: Sym[] = [];
  for (const b of blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) for (const w of l.words || []) for (const s of w.symbols || []) if (/^\d$/.test(s.text)) out.push(s);
  return out;
}

/** kor 결과의 글자(text)는 그대로 두고, 숫자만 순서대로 바꾼다 — 상자 순회 순서의 숫자 개수와 text 의 숫자 개수가 같을 때만 */
export function mergeDigits(korText: string, kor: Block[] | null | undefined, eng: Block[] | null | undefined): { text: string; fixed: number } {
  const K = digitIndex(kor);
  // eng 쪽은 숫자뿐 아니라 영문 한 글자도 본다 — kor 가 'km'·'E-9' 의 글자를 숫자로 잘못 읽은 경우(2102·6-9)를 되돌린다
  const E = symIndex(eng);
  const textDigits = (korText.match(/\d/g) || []).length;
  if (!K.length || !E.length || K.length !== textDigits) return { text: korText, fixed: 0 };
  let prev: Sym | null = null;
  const rep: string[] = K.map((s) => {
    let best: Sym | null = null, bo = 0;
    for (const e of E) { const o = overlap(s.bbox, e.bbox); if (o > bo) { bo = o; best = e; } }
    const pick = best && bo >= 0.5 ? best : null;
    // 숫자 두 개가 같은 영문 한 글자에 겹치면(2kkm) 한 번만 쓴다
    const dup = pick && pick === prev && !/\d/.test(pick.text);
    prev = pick;
    return pick ? (dup ? "" : pick.text) : s.text;
  });
  let k = 0, fixed = 0;
  const text = korText.replace(/\d/g, (d) => { const r = rep[k++] ?? d; if (r !== d) fixed++; return r; });
  return { text, fixed };
}
