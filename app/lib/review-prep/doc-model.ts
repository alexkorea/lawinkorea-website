// 문서 모델 — 미리보기·Word·PDF 가 같은 블록을 쓴다.
import type { Lang } from "./i18n";
export type Block =
  | { t: "title"; text: string }
  | { t: "to"; text: string }
  | { t: "h"; text: string }
  | { t: "p"; text: string; id?: string; ai?: boolean; check?: string[]; /** LAW-FILL-1201: 입력이 없어 일반 문장으로 채움(미리보기에서만 표시, 파일엔 표시 없음) */ filled?: boolean }
  | { t: "kv"; k: string; v: string }
  | { t: "note"; text: string }
  | { t: "sign"; lines: string[] };
export type Doc = { kind: "checklist" | "statement" | "petition"; title: string; draft: boolean; blocks: Block[]; fileBase: string; /** LAW-PAY-1201: 결제 전·수사 중 초안 — 미리보기·파일 모든 쪽에 표시 */ watermark?: string;
  /** LAW-I18N-1201: 문서 언어(없으면 한국어 제출본). 번역본은 글꼴 묶음이 달라진다 */ lang?: Lang;
  /** LAW-I18N-1201: 확인용 번역본 표시 — 첫 쪽 맨 위와 모든 쪽 머리글에 빨간 글씨 */ banner?: string };

/** LAW-FILL-1201(보스 8829): 본인 정보 칸이 비면 인쇄 후 손으로 적을 밑줄 — 대괄호 안내문 금지 */
export const BLANK = "__________";
export const NEEDS_TRANSLATION = "〔번역 필요〕";

/** 한글 없이 다른 글자(라틴·한자·키릴·태국 등)로만 된 문장 — 제출본은 한국어여야 하므로 표시한다 */
export function isForeign(text: string): boolean {
  const letters = text.replace(/[\s\d\p{P}\p{S}]/gu, "");
  if (letters.length < 4) return false;
  const hangul = (letters.match(/[가-힣ㄱ-ㆎ]/g) || []).length;
  return hangul / letters.length < 0.3;
}

export function docToPlain(d: Doc): string {
  return d.blocks
    .map((b) => {
      switch (b.t) {
        case "kv": return `${b.k}: ${b.v}`;
        case "sign": return b.lines.join("\n");
        default: return b.text;
      }
    })
    .join("\n\n");
}

export const todayKo = (d = new Date()) => `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
export const dateKo = (iso?: unknown) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
  return m ? `${+m[1]}년 ${+m[2]}월 ${+m[3]}일` : "";
};
