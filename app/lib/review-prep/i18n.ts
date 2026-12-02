// LAW-I18N-1201(보스 msg 8758) — 사범심사 도구 화면 다국어(en·zh·ja·vi).
//  · 화면 문구는 한국어 원문을 그대로 키로 쓴다: t("한국어 문장", {n: 3}) → 현재 언어 번역(없으면 한국어 그대로).
//  · 번역 원고(사람이 고치는 곳): content/review-prep/i18n/<언어>.yaml — `"한국어 원문": "번역"` (ui: 화면 문구, rules: rules.yaml·petition.yaml 문구)
//    → scripts/review-prep-rules.mjs 가 app/data/review-prep-i18n.<언어>.generated.json 으로 만든다(prebuild).
//  · 규칙(RULES·PETITION)도 같은 사전으로 바꿔 끼운다(rules.ts setActiveRules). 서류 이름은 '번역 (한국어 공식 명칭)'.
//  · 제출용 한국어 문서는 언제나 withLang("ko", …) 안에서 만든다 — 화면 언어와 상관없이 한국어 규칙·문구.
//  · N_("…") 는 번역 표시만 하는 빈 함수(상수 표 안의 문구를 추출 대상으로 잡기 위함). 보여 줄 때 t(x) 로 바꾼다.
export type Lang = "ko" | "en" | "zh" | "ja" | "vi";
export const LANGS: Lang[] = ["ko", "en", "zh", "ja", "vi"];
export const LANG_NAME: Record<Lang, string> = { ko: "한국어", en: "English", zh: "中文(简体)", ja: "日本語", vi: "Tiếng Việt" };
/** AI 번역 요청에 쓰는 언어 이름(영어) */
export const LANG_EN: Record<Lang, string> = { ko: "Korean", en: "English", zh: "Simplified Chinese", ja: "Japanese", vi: "Vietnamese" };
export const isLang = (x: unknown): x is Lang => typeof x === "string" && (LANGS as string[]).includes(x);

type Dict = Record<string, string>;
const dicts: Partial<Record<Lang, Dict>> = { ko: {} };
let cur: Lang = "ko";
/** 바꿔 끼울 규칙 묶음 — rules.ts 가 등록(순환 import 피하려고 콜백) */
let onSwitch: ((l: Lang, d: Dict) => void) | null = null;
export const _registerRulesSwitch = (f: (l: Lang, d: Dict) => void) => { onSwitch = f; f(cur, dicts[cur] || {}); };

export const getLang = (): Lang => cur;
export const N_ = (s: string) => s;

function fill(s: string, vars?: Record<string, unknown>): string {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k] ?? "") : m));
}
/** 화면 문구 번역. 사전에 없으면 한국어 그대로(빌드 검사에서 빠진 번역을 알려 준다). */
export function t(ko: string, vars?: Record<string, unknown>): string {
  if (cur === "ko" || !ko) return fill(ko, vars);
  const d = dicts[cur];
  return fill((d && d[ko]) || ko, vars);
}
/** 사전에 정확히 있는 경우만 번역(없으면 undefined) — 동적 값(저장된 라벨 등)에 */
export const tMaybe = (ko: string): string | undefined => (cur === "ko" ? ko : dicts[cur]?.[ko]);

function apply(l: Lang) {
  cur = l;
  onSwitch?.(l, dicts[l] || {});
}
/** fn 을 다른 언어로 잠깐 실행(동기 함수만). 제출용 한국어 문서: withLang("ko", () => compose…) */
export function withLang<T>(l: Lang, fn: () => T): T {
  if (l === cur) return fn();
  const prev = cur;
  apply(l);
  try { return fn(); } finally { apply(prev); }
}
export const hasDict = (l: Lang) => l === "ko" || !!dicts[l];

/** 언어 사전 불러오기(브라우저 전용, 언어별로 따로 쪼개진 파일) — 불러온 뒤 화면 언어로 설정 */
export async function loadLang(l: Lang): Promise<void> {
  if (!dicts[l]) {
    const m =
      l === "en" ? await import("../../data/review-prep-i18n.en.generated.json")
      : l === "zh" ? await import("../../data/review-prep-i18n.zh.generated.json")
      : l === "ja" ? await import("../../data/review-prep-i18n.ja.generated.json")
      : l === "vi" ? await import("../../data/review-prep-i18n.vi.generated.json")
      : { default: {} };
    dicts[l] = (m as { default: Dict }).default || (m as unknown as Dict);
  }
  apply(l);
  if (typeof document !== "undefined") document.documentElement.lang = l === "zh" ? "zh-Hans" : l;
}

/** 이 화면의 주소 앞 언어 — /en/review-prep/... */
export const langPath = (p: string, l: Lang = cur) => `/${l}${p.startsWith("/") ? p : "/" + p}`;
