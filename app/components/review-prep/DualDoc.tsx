"use client";
// LAW-I18N-1201(보스 msg 8758 2·3) — 한국어 제출본 + 사용자 언어 확인본을 나란히(모바일은 탭).
//  · 번역은 자동: 한국어 문서가 정해지고(AI 작성 끝·입력 멈춤 1.5초) 화면에 보이면, 번역 안 된 문단만 한 번에 보낸다.
//  · 문단별 고치기: 한국어 쪽을 고치면 그 문단만 다시 번역, 번역본 쪽을 고치면 한국어 제출본 문단을 다시 쓴다(x2ko, 가드).
//  · 번역은 이 기기(각 화면 저장 객체 안)에만 남는다. AI 사용 기록(호출 수·토큰·비용)도 함께.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Block, Doc } from "../../lib/review-prep/doc-model";
import { t, LANG_NAME, type Lang } from "../../lib/review-prep/i18n";
import { buildTranslated, planTranslation, hashKey, maskFor, type TrMap } from "../../lib/review-prep/translate-doc";
import { requestTranslate, PolishError, polishFailText, type Names } from "../../lib/review-prep/ai-hook";
import { fillPII, type PolishKind } from "../../lib/review-prep/ai-core";
import { DocView } from "./ui";

export type TrUse = { calls: number; input: number; output: number; usd: number };
export type TrState = { lang: string; map: TrMap; chk: Record<string, string[]>; use: TrUse; prov?: string; fallback?: string };
const EMPTY: TrState = { lang: "", map: {}, chk: {}, use: { calls: 0, input: 0, output: 0, usd: 0 } };
const IDLE_MS = 1500;
const MAX_UNITS = 40;

type Opts = { kind: PolishKind; lang: Lang; names: Names; /** 번역해도 되는 때(결제됨·AI 작성 끝남) */ ready: boolean; /** 왜 아직 안 하는지(화면 안내) */ waitNote?: string };

export function useDocTranslation(ko: Doc | null, o: Opts, st0: TrState | null | undefined, setSt: (s: TrState) => void) {
  const st = st0 && st0.lang === o.lang ? st0 : { ...EMPTY, lang: o.lang };
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState<{ sig: string; code: string } | null>(null);
  const [idleSig, setIdleSig] = useState("");
  const [visible, setVisible] = useState(false);
  const obs = useRef<IntersectionObserver | null>(null);
  const on = o.lang !== "ko";
  const plan = useMemo(() => (on && ko ? planTranslation(ko, o.lang, o.names) : null), [on, ko, o.lang, o.names]);
  const missing = useMemo(() => (plan ? plan.units.filter((u) => st.map[u.key] === undefined) : []), [plan, st.map]);
  const sig = missing.map((u) => u.key).join("|");
  const built = useMemo(() => (on && ko ? buildTranslated(ko, o.lang, o.names, st.map, st.chk) : null), [on, ko, o.lang, o.names, st.map, st.chk]);
  useEffect(() => { const tm = setTimeout(() => setIdleSig(sig), IDLE_MS); return () => clearTimeout(tm); }, [sig]);
  const viewRef = useCallback((el: HTMLElement | null) => {
    obs.current?.disconnect();
    if (!el || typeof IntersectionObserver === "undefined") { setVisible(!!el); return; }
    obs.current = new IntersectionObserver((es) => setVisible(es.some((e) => e.isIntersecting)), { rootMargin: "0px 0px -10% 0px" });
    obs.current.observe(el);
  }, []);
  useEffect(() => () => obs.current?.disconnect(), []);

  const addUse = (s: TrState, u?: { input?: number; output?: number; usd?: number; calls?: number }): TrUse => ({
    calls: s.use.calls + (u?.calls || 1), input: s.use.input + (u?.input || 0), output: s.use.output + (u?.output || 0), usd: Math.round((s.use.usd + (u?.usd || 0)) * 1e6) / 1e6,
  });
  const stRef = useRef(st); stRef.current = st;

  async function run() {
    if (!missing.length || busy) return;
    const s0 = sig;
    setBusy(true); setFail(null);
    try {
      const batch = missing.slice(0, MAX_UNITS);
      const r = await requestTranslate({ kind: o.kind, dir: "ko2x", lang: o.lang, paras: batch.map((u) => ({ id: u.key, text: u.text })) });
      const cur = stRef.current;
      const map = { ...cur.map }, chk = { ...cur.chk };
      for (const p of r.paras) { if (!p.text) continue; map[p.id] = p.text; if (p.check?.length) chk[p.id] = p.check; else delete chk[p.id]; }
      setSt({ ...cur, lang: o.lang, map, chk, use: addUse(cur, r.usage), prov: r.provider, fallback: r.fallback });
      if (r.paras.some((p) => !p.text)) setFail({ sig: s0, code: "partial" });
    } catch (e) {
      setFail({ sig: s0, code: e instanceof PolishError ? e.code : "network" });
    }
    setBusy(false);
  }
  useEffect(() => {
    if (!on || !o.ready || busy || !missing.length || !visible || idleSig !== sig) return;
    if (fail && fail.sig === sig) return;
    void run();
  }, [on, o.ready, busy, missing.length, visible, idleSig, sig, fail]); // eslint-disable-line react-hooks/exhaustive-deps

  /** 번역본 문단 i 를 사용자가 고침 → 한국어 제출본 문단을 다시 씀. 성공하면 한국어 글을 돌려준다(앱이 그 문단 수정으로 반영). */
  async function editTr(i: number, text: string): Promise<string | null> {
    if (!ko) return null;
    setBusy(true); setFail(null);
    try {
      const masked = maskFor(text, o.names);
      const r = await requestTranslate({ kind: o.kind, dir: "x2ko", lang: o.lang, paras: [{ id: "p" + i, text: masked }] });
      const p = r.paras[0];
      const cur = stRef.current;
      if (!p?.text) { setSt({ ...cur, use: addUse(cur, r.usage) }); setFail({ sig: "edit", code: "partial" }); setBusy(false); return null; }
      const koText = fillPII(p.text, { applicant: o.names.applicant, writer: o.names.writer });
      // 새 한국어 문장의 번역 = 사용자가 쓴 글(다시 번역하지 않는다)
      const key = hashKey(maskFor(koText, o.names));
      const chk = { ...cur.chk };
      if (p.check?.length) chk[key] = p.check.map((c) => `한국어로 옮김: ${c}`); else delete chk[key];
      setSt({ ...cur, map: { ...cur.map, [key]: masked }, chk, use: addUse(cur, r.usage) });
      setBusy(false);
      return koText;
    } catch (e) {
      setFail({ sig: "edit", code: e instanceof PolishError ? e.code : "network" });
      setBusy(false);
      return null;
    }
  }
  const failNow = fail && (fail.sig === sig || fail.sig === "edit") ? fail : null;
  const buildFor = (d: Doc | null): Doc | null => (on && d ? buildTranslated(d, o.lang, o.names, st.map, st.chk).doc : null);
  return { on, lang: o.lang, buildFor, doc: built?.doc || null, pending: built?.pending || 0, busy, fail: failNow, retry: () => { setFail(null); void run(); }, editTr, viewRef, use: st.use, prov: st.prov, fallback: st.fallback, ready: o.ready, waitNote: o.waitNote };
}
export type DocTr = ReturnType<typeof useDocTranslation>;

/** 문단 하나 — 미리보기 블록 그리기(DocView 와 같은 모양) */
function BlockView({ b, edit }: { b: Block; edit?: ReactNode }) {
  switch (b.t) {
    case "title": return <div className="t">{b.text}</div>;
    case "to": return <div className="to">{b.text}</div>;
    case "h": return <div className="h">{b.text}</div>;
    case "kv": return <div className="kv"><b>{b.k}:</b> {b.v}</div>;
    case "note": return <div className="note">{b.text}</div>;
    case "sign": return <div className="sign">{b.lines.map((l, j) => <div key={j}>{l}</div>)}</div>;
    default: return (
      <div className={`p${b.check ? " chk" : ""}${b.filled ? " filled" : ""}`} title={b.filled ? t("입력하지 않아 일반 문장으로 채웠습니다 — 고치면 더 설득력 있어집니다. (Word·PDF 에는 표시되지 않습니다)") : undefined} data-ai={b.ai ? "1" : undefined} data-check={b.check ? "1" : undefined}>
        {b.text.startsWith("〔") ? <mark>{b.text}</mark> : b.text || <span className="rp-small" data-rp="tr-pending">{t("번역 중…")}</span>}
        {b.check && <span className="rp-chk" data-rp="check">{t("확인 필요:")} {b.check.map((c) => t(c)).join(" · ")}</span>}
        {edit}
      </div>
    );
  }
}

/**
 * 두 문서 나란히. ko: 한국어 제출본(화면용, 가림 적용된 것), tr: useDocTranslation 결과.
 * onEditKo(i, 새 한국어): 앱이 한국어 문단 수정으로 반영(StatementApp edits 등). 없으면 문단 고치기 단추를 안 보인다.
 */
export function DualDoc({ ko, tr, onEditKo, lockedNote, trDoc: trDocIn }: { ko: Doc; tr: DocTr; onEditKo?: (i: number, text: string) => void; lockedNote?: ReactNode; /** 화면용 번역본(번호 가림 등 적용) — 없으면 tr.doc */ trDoc?: Doc | null }) {
  const [tab, setTab] = useState<"ko" | "tr">("ko");
  const [ed, setEd] = useState<{ side: "ko" | "tr"; i: number; text: string } | null>(null);
  const trDoc = trDocIn !== undefined ? trDocIn : tr.doc;
  const lname = LANG_NAME[(trDoc?.lang || tr.lang) as Lang] || "";
  const save = async () => {
    if (!ed || !onEditKo) return;
    if (ed.side === "ko") { onEditKo(ed.i, ed.text); setEd(null); return; }
    const k = await tr.editTr(ed.i, ed.text);
    if (k !== null) { onEditKo(ed.i, k); setEd(null); }
  };
  const editor = (side: "ko" | "tr", i: number, b: Block) => {
    if (!onEditKo || b.t !== "p") return null;
    if (side === "tr" && (!tr.doc || !b.text)) return null;
    if (ed && ed.side === side && ed.i === i)
      return (
        <div className="rp-pedit" data-rp={`pedit-${side}`}>
          <textarea aria-label={side === "ko" ? t("한국어 제출본 문단 {n} 고치기", { n: i + 1 }) : t("번역본 문단 {n} 고치기", { n: i + 1 })} value={ed.text} onChange={(e) => setEd({ ...ed, text: e.target.value })} lang={side === "ko" ? "ko" : tr.doc?.lang} />
          <div className="rp-btns" style={{ margin: "6px 0 0" }}>
            <button type="button" className="rp-btn" disabled={tr.busy} onClick={save} data-rp={`pedit-save-${side}`}>{side === "tr" ? (tr.busy ? t("한국어로 옮기는 중…") : t("저장하고 한국어 제출본에 반영")) : t("저장")}</button>
            <button type="button" className="rp-btn sub" onClick={() => setEd(null)}>{t("취소")}</button>
          </div>
          {side === "tr" && <p className="rp-help">{t("고친 문장은 AI가 한국어 제출본 문장으로 옮깁니다. 저장한 뒤 한국어 쪽 문장을 꼭 확인하세요.")}</p>}
          {side === "ko" && tr.on && <p className="rp-help">{t("저장하면 이 문단의 번역도 자동으로 다시 만듭니다.")}</p>}
        </div>
      );
    return <button type="button" className="rp-pbtn" onClick={() => setEd({ side, i, text: b.text })} data-rp={`pedit-${side}-${i}`} aria-label={t("문단 {n} 고치기", { n: i + 1 })}>{t("고치기")}</button>;
  };
  const head = (d: Doc) => (
    <>
      {d.banner && <div className="draft rp-banner-tr" data-rp="tr-banner">【{d.banner}】</div>}
      {d.watermark && <div className="draft" data-rp="wm-note">【{d.watermark}】</div>}
    </>
  );
  return (
    <div className="rp-dual" data-tab={tab} data-rp="dual">
      <div className="rp-tabs rp-dual-tabs" role="tablist" aria-label={t("문서 고르기")}>
        <button type="button" role="tab" aria-selected={tab === "ko"} className={tab === "ko" ? "on" : ""} onClick={() => setTab("ko")} data-rp="dual-tab-ko">{t("한국어 제출본")}</button>
        <button type="button" role="tab" aria-selected={tab === "tr"} className={tab === "tr" ? "on" : ""} onClick={() => setTab("tr")} data-rp="dual-tab-tr">{t("{lang} 확인용", { lang: lname })}</button>
      </div>
      <div className="rp-dual-cap" aria-hidden="true"><b>{t("한국어 제출본 — 출입국에 내는 문서")}</b><b>{t("{lang} 확인용 번역 — 제출용 아님", { lang: lname })}</b></div>
      {tr.busy && <p className="rp-ai-status" role="status" data-rp="tr-busy">{t("확인용 번역을 만드는 중입니다(보통 10~30초).")}</p>}
      {tr.fail && (
        <div className="rp-ai-fail" role="alert" data-rp="tr-fail">
          <b>{t("번역을 만들지 못했습니다")}</b>
          <p>{tr.fail.code === "partial" ? t("일부 문단이 번역되지 않았습니다. 다시 시도해 주세요.") : polishFailText(tr.fail.code)} {t("한국어 제출본은 그대로 쓸 수 있습니다.")}</p>
          {tr.fail.code !== "quota" && tr.fail.code !== "pay_required" && <button type="button" className="rp-btn" onClick={tr.retry} data-rp="tr-retry">{t("번역 다시 시도")}</button>}
        </div>
      )}
      {!trDoc || !tr.ready ? null : tr.fallback && <p className="rp-banner warn" data-rp="tr-fallback">{t("고급 AI(Claude)를 쓸 수 없어 무료 AI로 번역했습니다. 번역이 덜 정확할 수 있습니다.")}</p>}
      <div className="rp-dual-grid">
        <div className="rp-doc rp-dual-col ko" lang="ko" data-rp="doc" data-doc-lang="ko" data-watermark={ko.watermark || undefined}>{head(ko)}</div>
        <div className="rp-doc rp-dual-col tr" lang={trDoc?.lang === "zh" ? "zh-Hans" : trDoc?.lang} data-rp="doc-tr" data-doc-lang={trDoc?.lang}>
          {trDoc && tr.ready ? head(trDoc) : <div className="rp-tr-wait" data-rp="tr-wait">{lockedNote || tr.waitNote || t("확인용 번역은 한국어 제출본이 정해지면 자동으로 만들어집니다.")}</div>}
        </div>
        {ko.blocks.map((b, i) => (
          <div className="rp-dual-row" key={i} data-i={i}>
            <div className="rp-doc rp-dual-col ko" lang="ko"><BlockView b={b} edit={editor("ko", i, b)} /></div>
            <div className="rp-doc rp-dual-col tr" lang={trDoc?.lang === "zh" ? "zh-Hans" : trDoc?.lang}>{trDoc && tr.ready ? <BlockView b={trDoc.blocks[i]} edit={editor("tr", i, trDoc.blocks[i])} /> : null}</div>
          </div>
        ))}
      </div>
      {tr.use.calls > 0 && <p className="rp-small" data-rp="ai-use">{t("번역 AI 사용: {calls}회 · 토큰 입력 {input} / 출력 {output}", { calls: tr.use.calls, input: tr.use.input.toLocaleString(), output: tr.use.output.toLocaleString() })}</p>}
    </div>
  );
}

/** 결제·AI 와 상관없는 문서(필요서류 목록)도 같은 모양으로 나란히 — 번역은 규칙 사전으로 이미 끝난 문서 */
export function DualStatic({ ko, tr }: { ko: Doc; tr: Doc }) {
  const fake: DocTr = { on: true, lang: (tr.lang || "en") as Lang, buildFor: () => tr, doc: tr, pending: 0, busy: false, fail: null, retry: () => {}, editTr: async () => null, viewRef: () => {}, use: { calls: 0, input: 0, output: 0, usd: 0 }, prov: undefined, fallback: undefined, ready: true, waitNote: undefined };
  if (ko.blocks.length !== tr.blocks.length) return <><DocView doc={ko} /><DocView doc={tr} /></>;
  return <DualDoc ko={ko} tr={fake} />;
}
