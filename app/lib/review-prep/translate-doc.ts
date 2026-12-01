// LAW-I18N-1201(보스 msg 8758 2·3) — 한국어 제출본 → 사용자 언어 확인본.
//  · 블록 구조를 그대로 두고 글만 바꾼다 → 두 문서의 문단 수가 언제나 같다(문단 i ↔ 문단 i).
//  · 고정 글(제목·절 제목·항목 이름·서명란 이름)은 사전(t)으로, 문장(p·note·to·항목 값)은 AI 번역으로.
//  · AI 로 보내기 전 이름·번호·연락처는 자리표시자로 가린다(ai-core maskPII). 성명·생년월일·번호·연락처 칸 값은 아예 보내지 않는다.
//  · 번역은 '가린 한국어 문장'의 해시로 기억한다 → 한 문단을 고치면 그 문단만 다시 번역된다(짝 문단 자동 재번역).
import type { Block, Doc } from "./doc-model";
import { maskPII, fillPII } from "./ai-core";
import { t, N_, withLang, type Lang } from "./i18n";
import type { Names } from "./ai-hook";

/** 문서의 고정 글 — 번역 원고(content/review-prep/i18n/<언어>.yaml ui:)에서 옮긴다 */
export const DOC_FIXED = [
  N_("반성문"), N_("탄원서"),
  N_("확인한 사건 경과"), N_("재발방지를 위한 다짐"), N_("피해·위험에 대한 인식"), N_("피해 회복·시정을 위해 한 일"), N_("실제로 시행한 재발방지 조치"), N_("앞으로의 계획"), N_("체류 유지 요청"),
  N_("본인 정보"), N_("탄원인 정보"), N_("판결·처분 정보"),
  N_("1. 신청인과의 관계"), N_("2. 제가 직접 확인한 사실"), N_("3. 신청인이 출국하면 생기는 영향"), N_("4. 출입국에 드리는 부탁"),
  N_("성명"), N_("국적"), N_("생년월일"), N_("성별"), N_("여권번호"), N_("외국인등록번호"), N_("체류자격"), N_("체류기간"), N_("연락처"), N_("신청인"), N_("탄원인"), N_("신청인과의 관계"),
  N_("신청인 국적"), N_("신청인 생년월일"), N_("신청인 여권번호"), N_("신청인 외국인등록번호"),
  N_("작성일"), N_("작성자"), N_("(서명)"),
];
const TITLE_KO: Record<string, string> = { "반 성 문": "반성문", "탄 원 서": "탄원서" };
/** 값을 AI 로 보내지 않고 그대로 두는 항목(개인정보·번호·날짜) */
const KEEP_KV = new Set(["성명", "생년월일", "성별", "여권번호", "외국인등록번호", "연락처", "신청인", "탄원인", "체류기간", "신청인 생년월일", "신청인 여권번호", "신청인 외국인등록번호"]);
export const TR_BANNER_KO = "제출용 아님 — 확인용 번역";
N_("제출용 아님 — 확인용 번역");
N_("번역 안 됨"); N_("이름 자리 빠짐");

const hasHangul = (s: string) => /[가-힣]/.test(s);
/** 한국어 날짜(2026년 12월 1일) → 2026-12-01 (번역본의 고정 칸) */
export const isoDates = (s: string) => s.replace(/(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일/g, (_, y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
export function hashKey(s: string): string {
  let h1 = 5381, h2 = 52711;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = ((h1 << 5) + h1 + c) | 0; h2 = ((h2 << 5) + h2 + c * 31) | 0; }
  return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36) + ":" + s.length;
}
/** 사전에 있으면 사전 번역(언어 l 로) */
function fixed(ko: string, l: Lang): string | null {
  const tr = withLang(l, () => t(ko));
  return tr !== ko ? tr : null;
}

export type TrUnit = { key: string; text: string };
type Slot = { kind: "unit"; key: string } | { kind: "text"; text: string };
type BlockPlan =
  | { t: "title" | "to" | "h" | "note" | "p"; slot: Slot }
  | { t: "kv"; k: string; v: Slot }
  | { t: "sign"; lines: { label: string; value: Slot | null }[] };

/** 한국어 문서 → 번역할 조각(units) + 번역 문서 조립 계획 */
export function planTranslation(doc: Doc, l: Lang, names: Names): { units: TrUnit[]; plans: BlockPlan[] } {
  const units = new Map<string, string>();
  const unit = (ko: string): Slot => {
    const masked = maskPII(ko, names);
    if (!hasHangul(masked)) return { kind: "text", text: ko };
    const key = hashKey(masked);
    units.set(key, masked);
    return { kind: "unit", key };
  };
  const plans: BlockPlan[] = doc.blocks.map((b: Block): BlockPlan => {
    switch (b.t) {
      case "title": { const f = fixed(TITLE_KO[b.text] || b.text, l); return { t: "title", slot: f ? { kind: "text", text: f } : unit(b.text) }; }
      case "h": { const f = fixed(b.text, l); return { t: "h", slot: f ? { kind: "text", text: f } : unit(b.text) }; }
      case "kv": {
        const k = fixed(b.k, l) || b.k;
        if (KEEP_KV.has(b.k) || !hasHangul(b.v)) return { t: "kv", k, v: { kind: "text", text: fixed(b.v, l) || isoDates(b.v) } };
        return { t: "kv", k, v: unit(b.v) };
      }
      case "sign":
        return {
          t: "sign",
          lines: b.lines.map((ln) => {
            const m = /^([^:：]+)[:：]\s*(.*)$/.exec(ln);
            if (!m) return { label: fixed(ln, l) || ln, value: null };
            const label = fixed(m[1].trim(), l) || m[1].trim();
            const val = m[2].replace(/\(서명\)/, `(${fixed("(서명)", l)?.replace(/^\(|\)$/g, "") || "서명"})`);
            return { label, value: { kind: "text", text: isoDates(val) } };
          }),
        };
      default:
        return { t: b.t, slot: unit(b.text) };
    }
  });
  return { units: [...units.entries()].map(([key, text]) => ({ key, text })), plans };
}

export type TrMap = Record<string, string>;
/** 번역 문서 조립. 아직 번역 안 된 조각은 빈 글 + pending 표시(화면은 '번역 중'), check 는 번역 가드 표시 */
export function buildTranslated(doc: Doc, l: Lang, names: Names, map: TrMap, chk: Record<string, string[]> = {}): { doc: Doc; pending: number; plans: BlockPlan[] } {
  const { plans } = planTranslation(doc, l, names);
  let pending = 0;
  const fill = (s: Slot | null): string => {
    if (!s) return "";
    if (s.kind === "text") return s.text;
    const v = map[s.key];
    if (v === undefined) { pending++; return ""; }
    return fillPII(v, { applicant: names.applicant, writer: names.writer });
  };
  const ck = (s: Slot) => (s.kind === "unit" && chk[s.key]?.length ? chk[s.key] : undefined);
  const blocks: Block[] = plans.map((p, i): Block => {
    switch (p.t) {
      case "kv": return { t: "kv", k: p.k, v: fill(p.v) };
      case "sign": return { t: "sign", lines: p.lines.map((x) => (x.value ? `${x.label}: ${fill(x.value)}` : x.label)) };
      case "p": { const o = doc.blocks[i] as Extract<Block, { t: "p" }>; return { t: "p", text: fill(p.slot), id: o.id, ai: o.ai, check: ck(p.slot), ...(o.filled ? { filled: true } : {}) }; }
      default: return { t: p.t, text: fill(p.slot) } as Block;
    }
  });
  const banner = withLang(l, () => t(TR_BANNER_KO));
  return {
    doc: {
      ...doc, blocks, lang: l, watermark: undefined, draft: doc.draft,
      title: withLang(l, () => t(TITLE_KO[doc.title] || doc.title)),
      banner: banner === TR_BANNER_KO ? TR_BANNER_KO : `${banner} (${TR_BANNER_KO})`,
      fileBase: `${doc.fileBase}_${l}`,
    },
    pending, plans,
  };
}
/** 문단 i 의 AI 조각 키(번역본 문단을 고칠 때 — 고친 글을 그 한국어 문장의 번역으로 기억) */
export function unitKeyAt(doc: Doc, l: Lang, names: Names, i: number): string | null {
  const p = planTranslation(doc, l, names).plans[i];
  return p && "slot" in p && p.slot.kind === "unit" ? p.slot.key : null;
}
export const maskFor = maskPII;
