// Word(docx) 생성 — 직접 만든 OOXML + 글꼴 내장(obfuscated TrueType, ECMA-376). 서명란은 keepNext 로 한 쪽에 묶는다.
// LAW-I18N-1201: 번역본은 글꼴 여러 개(언어 글꼴 + 한글 LawDoc Myeongjo)를 모두 내장하고, 글자마다 가진 글꼴로 run 을 나눈다.
import type { Doc, Block } from "./doc-model";
import { makeZip } from "./zip";
import { segment, type LoadedFont } from "./docfonts";

export const DOC_FONT = "LawDoc Myeongjo";
export const FONT_URL = "/review-prep/fonts/lawdoc-myeongjo-regular.ttf";

let fontCache: Promise<Uint8Array> | null = null;
export function loadFont(): Promise<Uint8Array> {
  if (!fontCache)
    fontCache = fetch(FONT_URL).then((r) => {
      if (!r.ok) throw new Error("font " + r.status);
      return r.arrayBuffer().then((b) => new Uint8Array(b));
    });
  fontCache.catch(() => (fontCache = null));
  return fontCache;
}

const TAG: Record<string, string> = { ko: "ko-KR", en: "en-US", zh: "zh-CN", ja: "ja-JP", vi: "vi-VN" };
let LT = "ko-KR";
let CHAIN: { name: string; cov: Set<number> }[] = [{ name: DOC_FONT, cov: new Set() }];
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
function runs(text: string, o: { b?: boolean; sz?: number; color?: string } = {}) {
  const rpr = (fname: string) => `<w:rPr><w:rFonts w:ascii="${fname}" w:hAnsi="${fname}" w:eastAsia="${fname}" w:cs="${fname}"/>${o.b ? "<w:b/>" : ""}${o.color ? `<w:color w:val="${o.color}"/>` : ""}<w:sz w:val="${o.sz || 22}"/><w:szCs w:val="${o.sz || 22}"/><w:lang w:val="${LT}" w:eastAsia="${LT === "en-US" || LT === "vi-VN" ? "ko-KR" : LT}"/></w:rPr>`;
  const one = (ln: string) => (CHAIN.length > 1 ? segment(ln, CHAIN) : [{ text: ln, f: 0 }]).map((g) => `<w:r>${rpr(CHAIN[g.f].name)}<w:t xml:space="preserve">${esc(g.text)}</w:t></w:r>`).join("");
  return text
    .split("\n")
    .map((ln, i) => `${i ? `<w:r>${rpr(CHAIN[0].name)}<w:br/></w:r>` : ""}${one(ln)}`)
    .join("");
}
const para = (inner: string, ppr = "") => `<w:p><w:pPr>${ppr}<w:spacing w:after="120" w:line="384" w:lineRule="auto"/></w:pPr>${inner}</w:p>`;

function blockXml(b: Block): string {
  switch (b.t) {
    case "title": return `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:after="360"/></w:pPr>${runs(b.text, { b: true, sz: 40 })}</w:p>`;
    case "to": return para(runs(b.text, { b: true, sz: 24 }), `<w:spacing w:after="240"/>`);
    case "h": return `<w:p><w:pPr><w:keepNext/><w:spacing w:before="280" w:after="120"/></w:pPr>${runs(b.text, { b: true, sz: 26 })}</w:p>`;
    case "p": return para(runs(b.text), `<w:keepLines/>`);
    case "kv": return para(runs(b.k + ": ", { b: true }) + runs(b.v));
    case "note": return para(runs(b.text, { sz: 19, color: "555555" }), `<w:pBdr><w:left w:val="single" w:sz="12" w:space="6" w:color="999999"/></w:pBdr>`);
    case "sign":
      return b.lines
        .map((ln, i) => `<w:p><w:pPr>${i < b.lines.length - 1 ? "<w:keepNext/>" : ""}<w:keepLines/><w:jc w:val="right"/><w:spacing w:before="${i ? 160 : 600}" w:after="0"/></w:pPr>${runs(ln, { sz: 24 })}</w:p>`)
        .join("");
  }
}

function guid() {
  const h = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, "0")).join("").toUpperCase();
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
function obfuscate(font: Uint8Array, key: string) {
  const hex = key.replace(/-/g, "");
  const k = (hex.match(/../g) || []).map((x) => parseInt(x, 16)).reverse();
  const out = new Uint8Array(font);
  for (let i = 0; i < 32; i++) out[i] = font[i] ^ k[i % 16];
  return out;
}

/** fonts: 글꼴 묶음(docfonts.loadChain) — 한국어 제출본은 [LawDoc Myeongjo] 하나. 옛 호출(글꼴 바이트 하나)도 받는다. */
export async function buildDocx(doc: Doc, fontIn?: Uint8Array | LoadedFont[] | null): Promise<Blob> {
  const fonts: { name: string; bytes: Uint8Array | null; cov: Set<number>; key: string }[] = Array.isArray(fontIn) && fontIn.length
    ? fontIn.map((f) => ({ name: f.name, bytes: f.bytes, cov: f.cov, key: guid() }))
    : [{ name: DOC_FONT, bytes: (fontIn as Uint8Array | null) || null, cov: new Set<number>(), key: guid() }];
  CHAIN = fonts;
  LT = TAG[doc.lang || "ko"] || "ko-KR";
  const font = fonts[0].bytes;
  const key = fonts[0].key;
  const body = [
    ...(doc.banner ? [para(runs(`【${doc.banner}】`, { b: true, sz: 20, color: "B00020" }))] : []),
    ...(doc.watermark ? [para(runs(`【${doc.watermark}】`, { sz: 18, color: "B00020" }))] : doc.draft ? [para(runs("【초안】 제출 전 내용을 확인하고 최종본으로 다시 내려받으세요.", { sz: 18, color: "B00020" }))] : []),
    ...doc.blocks.map(blockXml),
  ].join("");
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${body}<w:sectPr>${doc.watermark || doc.banner ? '<w:headerReference w:type="default" r:id="rIdH1"/><w:footerReference w:type="default" r:id="rIdH2"/>' : ""}<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const fontTable = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:fonts ${W}>${fonts.map((f, i) => `<w:font w:name="${f.name}"><w:charset w:val="${f.name === DOC_FONT ? "81" : "00"}"/><w:family w:val="roman"/><w:pitch w:val="variable"/>${f.bytes ? `<w:embedRegular r:id="rIdF${i + 1}" w:fontKey="{${f.key}}"/>` : ""}</w:font>`).join("")}</w:fonts>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${fonts[0].name}" w:hAnsi="${fonts[0].name}" w:eastAsia="${fonts[0].name}" w:cs="${fonts[0].name}"/><w:sz w:val="22"/><w:lang w:val="${LT}" w:eastAsia="${LT === "en-US" || LT === "vi-VN" ? "ko-KR" : LT}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:wordWrap w:val="0"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`;
  const settings = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings ${W}>${fonts.some((f) => f.bytes) ? "<w:embedTrueTypeFonts/>" : ""}<w:defaultTabStop w:val="800"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`;
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="odttf" ContentType="application/vnd.openxmlformats-officedocument.obfuscatedFont"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/fontTable.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml"/>${doc.watermark || doc.banner ? '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : ""}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`;
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable" Target="fontTable.xml"/>${doc.watermark || doc.banner ? '<Relationship Id="rIdH1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/><Relationship Id="rIdH2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' : ""}</Relationships>`;
  const fontRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${fonts.map((f, i) => (f.bytes ? `<Relationship Id="rIdF${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/font" Target="fonts/font${i + 1}.odttf"/>` : "")).join("")}</Relationships>`;
  const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(doc.title)}</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`;
  const files: { name: string; data: Uint8Array | string }[] = [
    { name: "[Content_Types].xml", data: ct },
    { name: "_rels/.rels", data: rels },
    { name: "docProps/core.xml", data: core },
    { name: "word/document.xml", data: document },
    { name: "word/styles.xml", data: styles },
    { name: "word/settings.xml", data: settings },
    { name: "word/fontTable.xml", data: fontTable },
    { name: "word/_rels/document.xml.rels", data: docRels },
  ];
  // LAW-PAY-1201 워터마크 — 모든 쪽 머리글·바닥글에 빨간 글씨로
  if (doc.watermark || doc.banner) {
    const wmP = `<w:p><w:pPr><w:jc w:val="center"/></w:pPr>${runs(`【${doc.watermark || doc.banner}】`, { b: true, sz: doc.watermark ? 24 : 18, color: "B00020" })}</w:p>`;
    files.push({ name: "word/header1.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${W}>${wmP}</w:hdr>` });
    files.push({ name: "word/footer1.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${W}>${wmP}</w:ftr>` });
  }
  if (font) files.push({ name: "word/_rels/fontTable.xml.rels", data: fontRels });
  fonts.forEach((f, i) => { if (f.bytes) files.push({ name: `word/fonts/font${i + 1}.odttf`, data: obfuscate(f.bytes, f.key) }); });
  void key;
  const zip = await makeZip(files);
  return new Blob([zip as BlobPart], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}
