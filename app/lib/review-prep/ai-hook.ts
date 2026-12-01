// AI 문장 정리 자리(LAW-SABEOM-1201 1차는 끔 — 비용·허위 생성 위험, 맥7 지시).
// 나중에 붙일 때 규칙: 입력에 없는 날짜·금액·가족관계·직장 조치·처분 결과를 만들지 말 것. 실패하면 null/throw → 기본 서식 유지.
import type { Doc } from "./doc-model";

export const AI_POLISH_ENABLED = false;

export async function polish(doc: Doc, opts: { lang: string; simulateFail?: boolean }): Promise<Doc | null> {
  if (opts.simulateFail) throw new Error("simulated polish failure");
  if (!AI_POLISH_ENABLED) return null;
  void doc;
  return null;
}
