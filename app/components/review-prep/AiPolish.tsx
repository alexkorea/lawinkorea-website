"use client";
// LAW-AI-1201 — AI 문장 작성. 반성문·탄원서 화면 공용.
// LAW-STORE-1201(보스 8709): AI 작성본이 기본 —
//  · 입력이 끝나면(미리보기가 화면에 보이고 입력이 1.5초 멈추면) 버튼 없이 자동으로 AI 작성을 돌린다. 같은 입력으로 실패했으면 자동 재시도는 하지 않는다.
//  · 미리보기 맨 위에 'AI 작성본 / 기본 서식' 탭. AI 실패·한도 초과는 크게 표시하고 기본 서식을 보여 준다.
//  · Claude 한도 초과·오류로 무료 AI 가 대신 썼으면 그 사실을 안내한다.
// AI 결과는 이 기기(localStorage, 각 화면의 저장 객체 안)에만 남는다. 입력이 바뀌면 이전 AI 문장은 쓰지 않는다.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Doc } from "../../lib/review-prep/doc-model";
import type { PolishKind, PolishRequest, PolishResult } from "../../lib/review-prep/ai-core";
import { buildRequest, applyResult, reqSig, requestPolish, polishFailText, PolishError, type Names } from "../../lib/review-prep/ai-hook";
import { t } from "../../lib/review-prep/i18n";

export type AiState = { sig: string; sections: PolishResult["sections"]; model: string; useAi: boolean; rew: Record<string, number>; provider?: string; fallback?: PolishResult["fallback"] };
type Opts = { kind: PolishKind; mode: PolishRequest["mode"]; role?: string; context: string[]; names: Names; /** LAW-PAY-1201: 결제 전이면 안내 문구(AI 호출 안 함) */ locked?: string };

const IDLE_MS = 1500;
const MIN_FACT_CHARS = 20;

export function useAiPolish(base: Doc | null, o: Opts, ai: AiState | null | undefined, setAi: (a: AiState | null) => void) {
  const [busy, setBusy] = useState("");
  const [fail, setFail] = useState<{ sig: string; code: string } | null>(null);
  const [visible, setVisible] = useState(false);
  const [idleSig, setIdleSig] = useState("");
  const obs = useRef<IntersectionObserver | null>(null);
  const built = useMemo(() => (base ? buildRequest(base, o) : null), [base, o]);
  const sig = built ? reqSig(built.req) : "";
  const fresh = !!(ai && built && ai.sig === sig);
  const shown = useMemo(() => (!o.locked && base && built && ai && fresh && ai.useAi ? applyResult(base, built.layout, ai, o.names) : base), [base, built, ai, fresh, o.names, o.locked]);
  const flagged = shown ? shown.blocks.filter((b) => b.t === "p" && b.check).length : 0;
  const qs = () => new URLSearchParams(typeof location !== "undefined" ? location.search : "");
  const factChars = built ? built.req.sections.reduce((n, s) => n + s.facts.join("").length, 0) : 0;

  // 미리보기가 화면에 들어왔는지 — 앱이 미리보기 상자에 ref 로 붙인다
  const previewRef = useCallback((el: HTMLElement | null) => {
    obs.current?.disconnect();
    if (!el || typeof IntersectionObserver === "undefined") return;
    obs.current = new IntersectionObserver((es) => setVisible(es.some((e) => e.isIntersecting)), { rootMargin: "0px 0px -15% 0px" });
    obs.current.observe(el);
  }, []);
  useEffect(() => () => obs.current?.disconnect(), []);
  // 입력이 멈춘 뒤에만(타자 중에는 부르지 않음)
  useEffect(() => { const tm = setTimeout(() => setIdleSig(sig), IDLE_MS); return () => clearTimeout(tm); }, [sig]);

  async function run(only?: string) {
    if (!built) return;
    const s0 = sig;
    setBusy(only || "all"); setFail(null);
    try {
      const variant = only ? (ai?.rew?.[only] || 0) + 1 : 0;
      const r = await requestPolish(built.req, { simulateFail: qs().get("polish") === "fail", only, variant, model: qs().get("m") || undefined });
      const sections = only && ai && fresh ? { ...ai.sections, ...r.sections } : r.sections;
      setAi({ sig: s0, sections, model: r.model, useAi: true, rew: only ? { ...(ai?.rew || {}), [only]: variant } : {}, provider: r.provider, fallback: r.fallback });
    } catch (e) {
      setFail({ sig: s0, code: e instanceof PolishError ? e.code : "network" });
    }
    setBusy("");
  }

  // 자동 실행: 미리보기 보임 + 입력 멈춤 + 아직 이 입력으로 만든 AI 문장 없음 + 같은 입력으로 실패한 적 없음 + 사용자가 '기본 서식'을 고르지 않음
  const prefersBase = !!ai && ai.useAi === false;
  useEffect(() => {
    if (o.locked || !built || busy || fresh || prefersBase || !visible || idleSig !== sig || factChars < MIN_FACT_CHARS) return;
    if (fail && fail.sig === sig) return;
    void run();
  }, [built, busy, fresh, prefersBase, visible, idleSig, sig, factChars, fail, o.locked]); // eslint-disable-line react-hooks/exhaustive-deps

  const showingAi = !!(fresh && ai?.useAi);
  const failNow = fail && fail.sig === sig ? fail : null;
  const pickAi = () => { if (fresh && ai) setAi({ ...ai, useAi: true }); else if (ai) setAi({ ...ai, useAi: true, sig: "" }); else void run(); };
  const pickBase = () => { if (ai) setAi({ ...ai, useAi: false }); else setAi({ sig: "", sections: {}, model: "", useAi: false, rew: {} }); };
  const waiting = !fresh && !busy && !failNow && !prefersBase && factChars >= MIN_FACT_CHARS;

  if (o.locked) {
    const lockedTop = <div className="rp-ai" data-rp="ai-panel"><p className="rp-banner info" data-rp="ai-locked">{t(o.locked)}</p></div>;
    return { shown: base, top: lockedTop, panel: lockedTop, previewRef, flagged: 0, usingAi: false, busy: false, settled: true };
  }
  const top = (
    <div className="rp-ai" data-rp="ai-panel">
      <div className="rp-tabs" role="tablist" aria-label={t("문서 보기")}>
        <button type="button" role="tab" aria-selected={showingAi || (!!busy && !prefersBase)} className={showingAi || (busy && !prefersBase) ? "on" : ""} onClick={pickAi} disabled={!!busy || !built} data-rp="ai-tab-ai">{t("AI 작성본")}</button>
        <button type="button" role="tab" aria-selected={!showingAi && !busy} className={!showingAi && !busy ? "on" : ""} onClick={pickBase} disabled={!!busy} data-rp="ai-tab-base">{t("기본 서식")}</button>
      </div>
      {busy === "all" && <p className="rp-ai-status" role="status" data-rp="ai-busy">{t("AI가 문장을 쓰는 중입니다(보통 10~40초). 끝날 때까지 아래에는 기본 서식을 보여 드립니다.")}</p>}
      {failNow && (
        <div className="rp-ai-fail" role="alert" data-rp="polish-fail">
          <b>{failNow.code === "quota" ? t("오늘 AI 작성 한도를 모두 썼습니다") : t("AI 문장 작성에 실패했습니다")}</b>
          <p>{t(polishFailText(failNow.code))} {t("아래 문서는")} <u>{t("AI가 쓰지 않은 기본 서식")}</u>{t("입니다.")}</p>
          {failNow.code !== "quota" && failNow.code !== "disabled" && <button type="button" className="rp-btn" onClick={() => run()} data-rp="ai-retry">{t("AI 작성 다시 시도")}</button>}
        </div>
      )}
      {showingAi && ai?.fallback && (
        <p className="rp-banner warn" data-rp="ai-fallback">{ai.fallback === "limit" ? t("오늘 고급 AI(Claude) 사용 한도를 넘어 무료 AI로 작성했습니다.") : t("고급 AI(Claude) 연결이 되지 않아 무료 AI로 작성했습니다.")} {t("문장이 덜 자연스러울 수 있으니 꼼꼼히 읽어 주세요.")}</p>
      )}
      {waiting && !visible && <p className="rp-small" data-rp="ai-wait">{t("입력을 마치고 이 미리보기를 보면 AI가 자동으로 문장을 씁니다.")}</p>}
      {ai && !fresh && ai.sig && !busy && <p className="rp-small" data-rp="ai-stale">{prefersBase ? t("입력이 바뀌어 이전 AI 문장 대신 기본 서식을 보여 줍니다.") : t("입력이 바뀌어 이전 AI 문장 대신 새 AI 문장을 만들 때까지 기본 서식을 보여 줍니다.")}</p>}
      {!showingAi && !busy && !failNow && prefersBase && <p className="rp-small" data-rp="ai-base">{t("기본 서식: 입력한 문장을 그대로 정리한 문서입니다. ‘AI 작성본’을 누르면 AI 문장으로 바뀝니다.")}</p>}
      {showingAi && built && (
        <>
          <p className="rp-help" style={{ margin: "6px 0 0" }}>{t("AI가 입력한 사실만으로 쓴 문장입니다. 입력하지 않은 사실(날짜·금액·합의·완료 등)은 넣지 않으며, 맞지 않는 문장은 자동으로 기본 문장으로 바꾸고")} <b>{t("확인 필요")}</b>{t("로 표시합니다. 이름·연락처는 보내지 않고, 보낸 내용은 서버에 저장하지 않습니다.")}</p>
          <div className="rp-ai-sec" data-rp="ai-sections">
            <button type="button" className="rp-btn sub" onClick={() => run()} disabled={!!busy} data-rp="ai-polish">{busy === "all" ? t("쓰는 중…") : t("AI로 전체 다시 쓰기")}</button>
            {built.layout.sections.map((s) => (
              <button key={s.id} type="button" className="rp-btn sub" disabled={!!busy} onClick={() => run(s.id)} data-rp={`ai-rewrite-${s.id}`}>{busy === s.id ? t("다시 쓰는 중…") : t("‘{title}’ 다시 쓰기", { title: t(s.title.replace(/^\d\.\s*/, "")) })}</button>
            ))}
          </div>
        </>
      )}
      {showingAi && flagged > 0 && <p className="rp-banner warn" data-rp="ai-flags">{t("확인 필요 문단 {n}개 — 입력과 맞지 않아 기본 문장으로 바꾼 곳입니다. 미리보기에서 직접 읽고 고쳐 주세요.", { n: flagged })}</p>}
      {showingAi && flagged === 0 && <p className="rp-small" data-rp="ai-ok">{t("AI 작성본 · 제출 전 모든 문장을 직접 읽어 사실과 같은지 확인하세요.")}</p>}
    </div>
  );
  // LAW-I18N-1201: 문서가 정해졌는지(AI 작성이 끝났거나 실패·기본 서식 선택·입력 부족) — 번역은 이때만 시작(같은 문서 두 번 번역 방지)
  const settled = !busy && (showingAi || !!failNow || prefersBase || factChars < MIN_FACT_CHARS || !built);
  return { shown, top, panel: top, previewRef, flagged, usingAi: showingAi, busy: !!busy, settled };
}
