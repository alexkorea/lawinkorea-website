/**
 * LAW-PAGES-1207 — /visa-issuance-restrictions · /entry-ban-periods 공용 형태.
 * 글자는 언어별 사전(T)으로만 붙인다. 렌더는 항상 sections·items 전체를 돌므로
 * 번역이 빠져도 항목 수는 줄지 않는다(fines 와 같은 원칙 — scripts/verify-restrictions.mjs 가 언어별 항목 수를 센다).
 */
export type RLoc = "ko" | "en" | "ja" | "zh" | "vi";
export const R_LOCALES: readonly RLoc[] = ["ko", "en", "ja", "zh", "vi"] as const;
export type T = Record<RLoc, string>;

export type RItem = {
  id: string;
  /** 카드 머리 배지(기간) — 없으면 섹션 배지 */
  badge?: T;
  text: T;
  /** 기간을 세기 시작하는 날·판정 시점 */
  when?: T;
  /** 원본 문서 항목 번호(대조용, 화면 미표시) */
  src?: string;
};

export type RSection = {
  id: string;
  title: T;
  badge?: T;
  tone?: "high" | "mid" | "low" | "info";
  /** "stack" = 배지를 글 위에(배지가 이름표일 때) */
  layout?: "stack";
  intro?: T;
  items: RItem[];
};

export type RFaq = { q: T; a: T };

export function rLocale(raw: string): RLoc {
  return (R_LOCALES as readonly string[]).includes(raw) ? (raw as RLoc) : "ko";
}

export const countItems = (s: RSection[]) => s.reduce((n, x) => n + x.items.length, 0);
