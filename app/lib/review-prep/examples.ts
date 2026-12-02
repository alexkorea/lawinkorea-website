// LAW-PAY-1202(보스 msg 9078) — 입력 칸 작성 예시. 원고: content/review-prep/examples.yaml (가상의 일반 사례)
//  → scripts/review-prep-rules.mjs 가 검사(칸 id·금지 표현) 후 생성물 examples 로 넣는다. 번역은 i18n 사전(t)으로.
import DATA from "../../data/review-prep-rules.generated.json";

export type Ex = { tag?: string; text: string; src?: "seen" | "record" | "heard" };
type ExData = { guide: string; statement: Record<string, Ex[]>; prep: Record<string, Ex[]>; petition: Record<string, Record<string, Ex[]>>; docs: Record<string, string> };
const E = ((DATA as unknown as { examples?: ExData }).examples || { guide: "", statement: {}, prep: {}, petition: {}, docs: {} }) as ExData;

export const EX_GUIDE = E.guide;
export const stmtEx = (k: string): Ex[] => E.statement[k] || [];
export const prepEx = (k: string): Ex[] => E.prep[k] || [];
/** 탄원서 질문 예시 — 탄원인 유형별 + 모든 유형 공통(all) */
export const petEx = (qid: string, role: string): Ex[] => [...(E.petition[qid]?.[role] || []), ...(E.petition[qid]?.all || [])];
export const docEx = (doc: string): string | undefined => E.docs[doc];
