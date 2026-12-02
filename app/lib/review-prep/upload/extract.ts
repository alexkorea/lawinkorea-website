// LAW-UPLOAD-1201 — 올린 파일에서 글자 꺼내기. 전부 이 브라우저 안에서만 돈다.
//  · PDF: pdf.js(우리 사이트 정적 파일)로 글자층을 읽고, 글자층이 거의 없는 쪽(스캔)은 그림으로 그려 OCR.
//  · 사진·스캔: tesseract.js(kor+eng, 우리 사이트 정적 파일)로 OCR. 언어 데이터는 받을 때만 내려받고 IndexedDB 에 캐시하지 않는다(cacheMethod none).
//  · 파일 바이트·추출 글자는 어떤 요청에도 실리지 않는다 — 요청은 정적 파일 GET(라이브러리·언어 데이터)뿐.
//  · 끝나면 OCR 워커·PDF 문서를 바로 닫아 메모리를 놓는다.
import { mergeDigits } from "./ocr-merge";
import { t } from "../i18n";
export type Progress = (msg: string, ratio?: number) => void;
export type Extracted = { text: string; method: "pdf-text" | "pdf-ocr" | "image-ocr" | "mixed"; pages: number; preview?: string };

const PDFJS = "/review-prep/vendor/pdfjs-4.10.38/pdf.min.mjs";
const PDFJS_WORKER = "/review-prep/vendor/pdfjs-4.10.38/pdf.worker.min.mjs";
const OCR = "/review-prep/ocr/";
const MAX_PAGES = 30;
export const MAX_BYTES = 25 * 1024 * 1024;

type PdfTextItem = { str: string; hasEOL?: boolean; transform: number[] };
type PdfPage = { getTextContent(): Promise<{ items: PdfTextItem[] }>; getViewport(o: { scale: number }): { width: number; height: number }; render(o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }): { promise: Promise<void> }; cleanup(): void };
type PdfDoc = { numPages: number; getPage(n: number): Promise<PdfPage>; destroy(): Promise<void> };
type PdfJs = { GlobalWorkerOptions: { workerSrc: string }; getDocument(o: Record<string, unknown>): { promise: Promise<PdfDoc>; destroy(): Promise<void> } };

let pdfjsP: Promise<PdfJs> | null = null;
function loadPdfjs(): Promise<PdfJs> {
  if (!pdfjsP) {
    // 주소를 변수로 넘긴다 — 문자열 그대로면 OpenNext(esbuild)가 서버 번들에서 그 경로를 찾으려다 빌드가 깨진다
    const url: string = new URL(PDFJS, location.origin).href;
    pdfjsP = (import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url) as Promise<PdfJs>).then((m) => {
      m.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      return m;
    });
    pdfjsP.catch(() => { pdfjsP = null; });
  }
  return pdfjsP;
}

function loadScript(src: string): Promise<void> {
  return new Promise((res, rej) => {
    if (document.querySelector(`script[data-rp="${src}"]`)) return res();
    const s = document.createElement("script");
    s.src = src; s.async = true; s.dataset.rp = src;
    s.onload = () => res(); s.onerror = () => { s.remove(); rej(new Error("load " + src)); };
    document.head.appendChild(s);
  });
}
type TWorker = { recognize(img: unknown, opts?: Record<string, unknown>, out?: Record<string, boolean>): Promise<{ data: { text: string; confidence: number; blocks?: unknown } }>; setParameters(p: Record<string, string>): Promise<unknown>; terminate(): Promise<unknown> };
type TesseractT = { createWorker(langs: string, oem: number, o: Record<string, unknown>): Promise<TWorker> };

async function ocrWorker(langs: string, onP?: Progress): Promise<TWorker> {
  await loadScript(OCR + "tesseract.min.js");
  const T = (window as unknown as { Tesseract?: TesseractT }).Tesseract;
  if (!T) throw new Error("ocr_load");
  const abs = (p: string) => new URL(p, location.origin).href;
  return T.createWorker(langs, 1, {
    workerPath: abs(OCR + "worker.min.js"),
    corePath: abs(OCR),
    langPath: abs(OCR + "lang"),
    gzip: true,
    cacheMethod: "none", // 언어 데이터도 IndexedDB 에 남기지 않는다
    workerBlobURL: false,
    logger: (m: { status: string; progress: number }) => {
      if (!onP) return;
      const st = m.status.includes("recogniz") ? t("글자 읽는 중") : m.status.includes("load") ? t("글자 인식 도구 준비 중") : t("준비 중");
      onP(st, m.progress);
    },
  });
}

function canvasFrom(src: CanvasImageSource, w: number, h: number, maxSide = 2600, minSide = 1400): HTMLCanvasElement {
  let s = Math.min(1, maxSide / Math.max(w, h));
  if (Math.max(w, h) * s < minSide) s = minSide / Math.max(w, h);
  const c = document.createElement("canvas");
  c.width = Math.round(w * s); c.height = Math.round(h * s);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}
function crop(c: HTMLCanvasElement, y0: number, y1: number): HTMLCanvasElement {
  const o = document.createElement("canvas");
  o.width = c.width; o.height = Math.round(c.height * (y1 - y0));
  o.getContext("2d")!.drawImage(c, 0, Math.round(c.height * y0), c.width, o.height, 0, 0, o.width, o.height);
  return o;
}
/** 흑백 + 대비 늘리기(스캔·사진 OCR 정확도) */
function gray(c: HTMLCanvasElement) {
  const ctx = c.getContext("2d")!;
  const im = ctx.getImageData(0, 0, c.width, c.height);
  const d = im.data;
  let lo = 255, hi = 0;
  for (let i = 0; i < d.length; i += 16) { const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; if (y < lo) lo = y; if (y > hi) hi = y; }
  const k = hi - lo > 40 ? 255 / (hi - lo) : 1;
  for (let i = 0; i < d.length; i += 4) { const y = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] - lo) * k; d[i] = d[i + 1] = d[i + 2] = y < 0 ? 0 : y > 255 ? 255 : y; }
  ctx.putImageData(im, 0, 0);
  im.data.fill(0);
}
/** LAW-JURIS-1201: 표 테두리(긴 가로·세로 선)를 흰색으로 지운다 — 테두리 있는 표 칸의 글자를 OCR 이 통째로 놓치는 문제 */
function removeLines(c: HTMLCanvasElement) {
  const ctx = c.getContext("2d")!;
  const W = c.width, H = c.height;
  const im = ctx.getImageData(0, 0, W, H);
  const d = im.data;
  const dark = (x: number, y: number) => d[(y * W + x) * 4] < 140;
  const kill: [number, number, number, number][] = [];
  const minH = Math.max(60, W * 0.12), minV = Math.max(40, H * 0.05);
  for (let y = 0; y < H; y++) { let run = 0; for (let x = 0; x <= W; x++) { if (x < W && dark(x, y)) run++; else { if (run >= minH) kill.push([x - run, y, run, 1]); run = 0; } } }
  for (let x = 0; x < W; x++) { let run = 0; for (let y = 0; y <= H; y++) { if (y < H && dark(x, y)) run++; else { if (run >= minV) kill.push([x, y - run, 1, run]); run = 0; } } }
  for (const [x0, y0, w, h] of kill) for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; }
  if (kill.length) ctx.putImageData(im, 0, 0);
  im.data.fill(0);
}
const wipeCanvas = (c?: HTMLCanvasElement | null) => { if (c) { c.width = 0; c.height = 0; } };

function itemsToText(items: PdfTextItem[]): string {
  let out = "";
  let lastY: number | null = null;
  for (const it of items) {
    const y = it.transform?.[5];
    if (lastY !== null && y !== undefined && Math.abs(y - lastY) > 2 && !out.endsWith("\n")) out += "\n";
    out += it.str;
    if (it.hasEOL) out += "\n";
    if (y !== undefined) lastY = y;
  }
  return out;
}

/** mode: judgment = 판결문(kor+eng), id = 신분증(kor+eng, 여권 MRZ 줄은 아래쪽을 영문·숫자만으로 한 번 더) */
export async function extractFile(file: File, mode: "judgment" | "id", onP?: Progress, signal?: { cancelled: boolean }): Promise<Extracted> {
  if (file.size > MAX_BYTES) throw new Error("too_big");
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (isPdf) return extractPdf(file, mode, onP, signal);
  if (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|heic|heif|bmp|gif|tiff?)$/i.test(file.name)) throw new Error("bad_type");
  onP?.(t("사진 여는 중"));
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions); }
  catch { throw new Error("image_decode"); }
  const c = canvasFrom(bmp, bmp.width, bmp.height);
  bmp.close();
  gray(c);
  removeLines(c);
  const preview = thumb(c);
  try { return { text: await ocrCanvas([c], mode, onP, signal), method: "image-ocr", pages: 1, preview }; }
  finally { wipeCanvas(c); }
}

function thumb(c: HTMLCanvasElement): string {
  const th = canvasFrom(c, c.width, c.height, 360, 0);
  const u = th.toDataURL("image/jpeg", 0.6);
  wipeCanvas(th);
  return u;
}

// 판결문: kor(한글 정확) + eng(숫자 정확) 두 번 읽고 숫자만 eng 값으로 바꾼다(ocr-merge.ts).
// 신분증: kor+eng(영문 이름) + eng 숫자 보정 + 여권 MRZ(아래 38% 를 영문·숫자·< 만으로).
async function ocrCanvas(cs: HTMLCanvasElement[], mode: "judgment" | "id", onP?: Progress, signal?: { cancelled: boolean }): Promise<string> {
  const main = await ocrWorker(mode === "judgment" ? "kor" : "kor+eng", onP);
  const eng = await ocrWorker("eng", onP);
  try {
    const parts: string[] = [];
    for (let i = 0; i < cs.length; i++) {
      if (signal?.cancelled) throw new Error("cancelled");
      onP?.(cs.length > 1 ? t("글자 읽는 중 ({i}/{n}쪽)", { i: i + 1, n: cs.length }) : t("글자 읽는 중"), 0);
      const rk = await main.recognize(cs[i], {}, { text: true, blocks: true });
      onP?.(cs.length > 1 ? t("숫자 확인 중 ({i}/{n}쪽)", { i: i + 1, n: cs.length }) : t("숫자 확인 중"), 0);
      const re = await eng.recognize(cs[i], {}, { text: true, blocks: true });
      parts.push(mergeDigits(rk.data.text, rk.data.blocks as never, re.data.blocks as never).text);
    }
    if (mode === "id" && cs.length === 1) {
      await eng.setParameters({ tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<", tessedit_pageseg_mode: "6" });
      const b = crop(cs[0], 0.62, 1);
      const r = await eng.recognize(b);
      wipeCanvas(b);
      parts.push("\n" + r.data.text);
    }
    return parts.join("\n\n");
  } finally {
    await main.terminate().catch(() => {});
    await eng.terminate().catch(() => {});
  }
}

async function extractPdf(file: File, mode: "judgment" | "id", onP?: Progress, signal?: { cancelled: boolean }): Promise<Extracted> {
  onP?.(t("PDF 여는 중"));
  const pdfjs = await loadPdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({
    data, isEvalSupported: false, disableAutoFetch: true, disableStream: true, useSystemFonts: false,
    cMapUrl: "/review-prep/vendor/pdfjs-4.10.38/cmaps/", cMapPacked: true,
    standardFontDataUrl: "/review-prep/vendor/pdfjs-4.10.38/standard_fonts/",
  });
  let doc: PdfDoc | null = null;
  const canv: HTMLCanvasElement[] = [];
  try {
    doc = await task.promise;
    const n = Math.min(doc.numPages, MAX_PAGES);
    const texts: string[] = [];
    const scanPages: number[] = [];
    let preview = "";
    for (let i = 1; i <= n; i++) {
      if (signal?.cancelled) throw new Error("cancelled");
      onP?.(t("PDF 글자 읽는 중 ({i}/{n}쪽)", { i, n }), i / n);
      const pg = await doc.getPage(i);
      const tc = await pg.getTextContent();
      const pt = itemsToText(tc.items);
      texts.push(pt);
      const need = pt.replace(/\s/g, "").length < 40;
      if (need || i === 1) {
        // 스캔 쪽은 그림 해상도를 살려 긴 변 약 3000px 로 그린다(작게 그리면 숫자를 잘못 읽는다)
        const base = pg.getViewport({ scale: 1 });
        const vp = pg.getViewport({ scale: need ? Math.min(5, Math.max(2.2, 3000 / Math.max(base.width, base.height))) : 0.6 });
        const c = document.createElement("canvas");
        c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
        await pg.render({ canvasContext: ctx, viewport: vp }).promise;
        if (i === 1) preview = thumb(c);
        if (need) { gray(c); removeLines(c); canv.push(c); scanPages.push(i - 1); } else wipeCanvas(c);
      }
      pg.cleanup();
    }
    let method: Extracted["method"] = "pdf-text";
    if (scanPages.length) {
      const o = await ocrCanvas(canv, mode, onP, signal);
      // 쪽별로 나눠 넣기 어려우니 OCR 글자를 스캔 쪽 자리에 한꺼번에 둔다
      const firstScan = scanPages[0];
      scanPages.forEach((p) => (texts[p] = ""));
      texts[firstScan] = o;
      method = scanPages.length === n ? "pdf-ocr" : "mixed";
    }
    return { text: texts.join("\n\n"), method, pages: n, preview };
  } finally {
    canv.forEach(wipeCanvas);
    try { if (data.byteLength) data.fill(0); } catch { /* pdf.js 워커로 넘겨져 이미 분리된 버퍼 */ }
    if (doc) await doc.destroy().catch(() => {});
    else await task.destroy().catch(() => {});
  }
}
