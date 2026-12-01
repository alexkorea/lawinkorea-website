// Word(docx) 생성 — 직접 만든 OOXML + 글꼴 내장(obfuscated TrueType, ECMA-376). 서명란은 keepNext 로 한 쪽에 묶는다.
import type { Doc, Block } from "./doc-model";
import { makeZip } from "./zip";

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

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
function runs(text: string, o: { b?: boolean; sz?: number; color?: string } = {}) {
  const rpr = `<w:rPr><w:rFonts w:ascii="${DOC_FONT}" w:hAnsi="${DOC_FONT}" w:eastAsia="${DOC_FONT}" w:cs="${DOC_FONT}"/>${o.b ? "<w:b/>" : ""}${o.color ? `<w:color w:val="${o.color}"/>` : ""}<w:sz w:val="${o.sz || 22}"/><w:szCs w:val="${o.sz || 22}"/><w:lang w:eastAsia="ko-KR"/></w:rPr>`;
  return text
    .split("\n")
    .map((ln, i) => `${i ? `<w:r>${rpr}<w:br/></w:r>` : ""}<w:r>${rpr}<w:t xml:space="preserve">${esc(ln)}</w:t></w:r>`)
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

export async function buildDocx(doc: Doc, font?: Uint8Array | null): Promise<Blob> {
  const key = guid();
  const body = [
    ...(doc.watermark ? [para(runs(`【${doc.watermark}】`, { sz: 18, color: "B00020" }))] : doc.draft ? [para(runs("【초안】 제출 전 내용을 확인하고 최종본으로 다시 내려받으세요.", { sz: 18, color: "B00020" }))] : []),
    ...doc.blocks.map(blockXml),
  ].join("");
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${body}<w:sectPr>${doc.watermark ? '<w:headerReference w:type="default" r:id="rIdH1"/><w:footerReference w:type="default" r:id="rIdH2"/>' : ""}<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const fontTable = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:fonts ${W}><w:font w:name="${DOC_FONT}"><w:charset w:val="81"/><w:family w:val="roman"/><w:pitch w:val="variable"/>${font ? `<w:embedRegular r:id="rIdF1" w:fontKey="{${key}}"/>` : ""}</w:font></w:fonts>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${DOC_FONT}" w:hAnsi="${DOC_FONT}" w:eastAsia="${DOC_FONT}" w:cs="${DOC_FONT}"/><w:sz w:val="22"/><w:lang w:val="ko-KR" w:eastAsia="ko-KR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:wordWrap w:val="0"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`;
  const settings = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings ${W}>${font ? "<w:embedTrueTypeFonts/>" : ""}<w:defaultTabStop w:val="800"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`;
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="odttf" ContentType="application/vnd.openxmlformats-officedocument.obfuscatedFont"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/fontTable.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml"/>${doc.watermark ? '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : ""}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`;
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable" Target="fontTable.xml"/>${doc.watermark ? '<Relationship Id="rIdH1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/><Relationship Id="rIdH2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' : ""}</Relationships>`;
  const fontRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdF1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/font" Target="fonts/font1.odttf"/></Relationships>`;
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
  if (doc.watermark) {
    const wmP = `<w:p><w:pPr><w:jc w:val="center"/></w:pPr>${runs(`【${doc.watermark}】`, { b: true, sz: 24, color: "B00020" })}</w:p>`;
    files.push({ name: "word/header1.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${W}>${wmP}</w:hdr>` });
    files.push({ name: "word/footer1.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${W}>${wmP}</w:ftr>` });
  }
  if (font) {
    files.push({ name: "word/_rels/fontTable.xml.rels", data: fontRels });
    files.push({ name: "word/fonts/font1.odttf", data: obfuscate(font, key) });
  }
  const zip = await makeZip(files);
  return new Blob([zip as BlobPart], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}
