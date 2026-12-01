"use client";
// LAW-AI-1201 — [AI로 문장 다듬기] 버튼·절별 다시 쓰기·확인 필요 안내. 반성문·탄원서 화면 공용.
// AI 결과는 이 기기(localStorage, 각 화면의 저장 객체 안)에만 남는다. 입력이 바뀌면 이전 AI 문장은 쓰지 않는다.
import { useMemo, useState } from "react";
import type { Doc } from "../../lib/review-prep/doc-model";
import type { PolishKind, PolishRequest, PolishResult } from "../../lib/review-prep/ai-core";
import { buildRequest, applyResult, reqSig, requestPolish, polishFailText, PolishError, type Names } from "../../lib/review-prep/ai-hook";

export type AiState = { sig: string; sections: PolishResult["sections"]; model: string; useAi: boolean; rew: Record<string, number> };
type Opts = { kind: PolishKind; mode: PolishRequest["mode"]; role?: string; context: string[]; names: Names };

export function useAiPolish(base: Doc | null, o: Opts, ai: AiState | null | undefined, setAi: (a: AiState | null) => void) {
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const built = useMemo(() => (base ? buildRequest(base, o) : null), [base, o]);
  const sig = built ? reqSig(built.req) : "";
  const fresh = !!(ai && built && ai.sig === sig);
  const shown = useMemo(() => (base && built && ai && fresh && ai.useAi ? applyResult(base, built.layout, ai, o.names) : base), [base, built, ai, fresh, o.names]);
  const flagged = shown ? shown.blocks.filter((b) => b.t === "p" && b.check).length : 0;
  const qs = () => new URLSearchParams(typeof location !== "undefined" ? location.search : "");

  async function run(only?: string) {
    if (!built) return;
    setBusy(only || "all"); setNotice("");
    try {
      const variant = only ? (ai?.rew?.[only] || 0) + 1 : 0;
      const r = await requestPolish(built.req, { simulateFail: qs().get("polish") === "fail", only, variant, model: qs().get("m") || undefined });
      const sections = only && ai && fresh ? { ...ai.sections, ...r.sections } : r.sections;
      setAi({ sig, sections, model: r.model, useAi: true, rew: only ? { ...(ai?.rew || {}), [only]: variant } : {} });
    } catch (e) {
      setNotice(polishFailText(e instanceof PolishError ? e.code : "network"));
    }
    setBusy("");
  }

  const panel = (
    <div className="rp-ai" data-rp="ai-panel">
      <b>AI로 문장 다듬기</b>
      <p className="rp-help" style={{ margin: "4px 0 0" }}>짧게 적은 내용을 심사 담당자가 읽기 좋은 공문 문장으로 다듬습니다. 입력하지 않은 사실(날짜·금액·합의·완료 등)은 넣지 않으며, 맞지 않는 문장은 자동으로 기본 문장으로 바꾸고 <b>확인 필요</b>로 표시합니다. 이름·연락처는 보내지 않고, 보낸 내용은 서버에 저장하지 않습니다.</p>
      <div className="rp-btns">
        <button type="button" className="rp-btn" onClick={() => run()} disabled={!!busy || !built} data-rp="ai-polish">{busy === "all" ? "다듬는 중…(최대 1분)" : fresh ? "AI로 전체 다시 쓰기" : "AI로 문장 다듬기"}</button>
        {fresh && ai && <button type="button" className="rp-btn sub" onClick={() => setAi({ ...ai, useAi: !ai.useAi })} data-rp="ai-toggle">{ai.useAi ? "기본 서식으로 보기" : "AI 문장으로 보기"}</button>}
      </div>
      {fresh && ai?.useAi && built && (
        <div className="rp-ai-sec" data-rp="ai-sections">
          {built.layout.sections.map((s) => (
            <button key={s.id} type="button" className="rp-btn sub" disabled={!!busy} onClick={() => run(s.id)} data-rp={`ai-rewrite-${s.id}`}>{busy === s.id ? "다시 쓰는 중…" : `‘${s.title.replace(/^\d\.\s*/, "")}’ 다시 쓰기`}</button>
          ))}
        </div>
      )}
      {ai && !fresh && <p className="rp-banner warn" data-rp="ai-stale">입력이 바뀌어 이전 AI 문장 대신 기본 서식을 보여 줍니다. 다시 다듬으려면 버튼을 눌러 주세요.</p>}
      {fresh && ai?.useAi && flagged > 0 && <p className="rp-banner warn" data-rp="ai-flags">확인 필요 문단 {flagged}개 — 입력과 맞지 않아 기본 문장으로 바꾼 곳입니다. 미리보기에서 직접 읽고 고쳐 주세요.</p>}
      {fresh && ai?.useAi && flagged === 0 && <p className="rp-small" data-rp="ai-ok">AI 문장 적용됨 · 그래도 제출 전 모든 문장을 직접 읽어 사실과 같은지 확인하세요.</p>}
      {notice && <p className="rp-banner warn" data-rp="polish-fail" role="status">{notice}</p>}
    </div>
  );
  return { shown, panel, flagged, usingAi: !!(fresh && ai?.useAi) };
}
