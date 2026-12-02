"use client";
import "./rp.css";
import { useEffect, useMemo, useState } from "react";
import { emptyPrep, selectedCases, optLabel, isPending, isFinalOutcome, noticeButPending, type PrepState } from "../../lib/review-prep/rules";
import { loadPrep, savePrep, loadStmt, saveStmt, clearApp, appSavedAt, pauseSaving, KEEP_DAYS, sessionChosen, markChosen } from "../../lib/review-prep/store";
import { DocIntake } from "./DocIntake";
import Intro from "./Intro";
import SampleGallery from "./SampleGallery";
import { JurisPicker } from "./JurisPicker";
import { applyIntakeToPrep, intakeOf, type IntakeOut } from "../../lib/review-prep/intake";
import { officeById, officeTo, OFFICES } from "../../lib/review-prep/juris";
import { useResume } from "./Resume";
import { composeStatement, statementFromPrep, needsFactMode, autoMeasures, hasJMeta, type StatementInput, type IdExtra, type JMeta } from "../../lib/review-prep/compose";
import { maskSensitive, maskTail } from "../../lib/review-prep/upload/mask";
import { useAiPolish, type AiState } from "./AiPolish";
import { STAGE_LABEL, PENDING_NOTE, NOTICE_PENDING_NOTE, WM_UNPAID, WM_PENDING } from "../../lib/review-prep/compose";
import { setPolishAuth } from "../../lib/review-prep/ai-hook";
import { payApi, payHeader } from "../../lib/review-prep/pay";
import { usePay, PayPanel, REFUND_CONFIRM, BundleCard } from "./PayPanel";
import { ChecklistBundle } from "./ChecklistBundle";
import { ExampleBox, isExampleText } from "./Example";
import { stmtEx } from "../../lib/review-prep/examples";
import type { Block, Doc } from "../../lib/review-prep/doc-model";
import { isForeign } from "../../lib/review-prep/doc-model";
import { UrgentPanel, DocView, Downloads } from "./ui";
import { useDocTranslation, DualDoc, type TrState } from "./DualDoc";
import { LANG_NAME } from "../../lib/review-prep/i18n";
import { t, N_, langPath, getLang, withLang } from "../../lib/review-prep/i18n";

// fromDoc: 서류에서 읽어 채운 칸(확인 전) — 칸 이름 → 서류 이름. officeId: 제출처로 고른 관할 관서
type Saved = { input: StatementInput; edits: Record<string, string>; lang: string; ack: boolean; ai?: AiState | null; fromDoc?: Record<string, string>; officeId?: string; /** LAW-I18N-1201 확인용 번역(이 기기에만) */ tr?: TrState | null };
// 짧게 적어도 된다 — 문장은 AI 작성본이 자동으로 만든다(입력에 없는 사실은 넣지 않음)
const Q6: [keyof StatementInput, string, string, string][] = [
  ["s1", N_("1) 내가 인정하거나 직접 확인한 사실"), N_("한두 줄이면 됩니다. 직접 확인한 것만."), N_("예: 2026-10-03 밤 회식 뒤 제 차를 운전, 단속에 걸림")],
  ["s2", N_("2) 이 일로 생긴 피해나 위험을 어떻게 생각하나요"), N_("한두 줄이면 됩니다."), N_("예: 사고가 났다면 다른 사람이 크게 다칠 수 있었음")],
  ["s3", N_("3) 피해를 회복하거나 바로잡기 위해 언제 무엇을 했나요"), N_("이미 한 일만, 한두 줄."), N_("예: 11-20 피해 금액 반환")],
  ["s4", N_("4) 다시 일어나지 않도록 실제로 바꾼 것"), N_("이미 한 일만, 한두 줄."), N_("예: 통근버스로 출퇴근, 차 열쇠는 아내가 보관")],
  ["s5", N_("5) 앞으로 할 조치와 기한"), "", N_("예: 12월 안에 교통안전교육 받을 예정")],
  ["s6", N_("6) 한국에서 가족 돌봄·치료·직장·학업 등 구체적인 사정"), "", N_("예: 초등학생 딸 둘 양육, 아내 혼자 돌보기 어려움")],
];

export default function StatementApp() {
  const [p, setP] = useState<PrepState>(emptyPrep());
  const [st, setSt] = useState<Saved | null>(null);
  const [editing, setEditing] = useState(false);
  // LAW-UPLOAD-1201: 신분증에서 불러온 번호·성별·체류기간 — 이 화면 메모리에만(저장·전송 안 함, 새로고침하면 사라짐)
  const [idX, setIdX] = useState<IdExtra & { aliases?: string[] }>({});
  const [maskPreview, setMaskPreview] = useState(true);
  const [maskDoc, setMaskDoc] = useState(false);
  // LAW-JURIS-1201 D: 1단계 = 서류 올리기 → 2단계 채운 값 확인 → 3단계 빈칸
  const [phase, setPhase] = useState<"intake" | "form">("intake");
  const [doneMsg, setDoneMsg] = useState("");
  const resume = useResume("app", appSavedAt, clearApp);
  // LAW-PAY-1201 선결제: 반성문 이용권이 있어야 AI 작성본·완성본(초안 표시 없음) 내려받기
  const pay = usePay();
  const paid = pay.summary.stmt;
  const pending = isPending(p);
  useEffect(() => { setPolishAuth(paid ? { "x-rp-pay": payHeader(paid) } : {}); }, [paid]);
  useEffect(() => { if (location.hash !== "#import" && sessionChosen("intake.stmt")) setPhase("form"); }, []);

  useEffect(() => {
    const prep = loadPrep();
    setP(prep);
    const saved = loadStmt<Saved>();
    const base = statementFromPrep(prep);
    // 필요서류 확인 1단계에서 올린 서류로 확인한 값(본인 정보·관할·판결 요지)
    const it = intakeOf(prep);
    const pf = it.profile || {};
    const off = officeById(it.officeId);
    const fd0: Record<string, string> = {};
    const fill = (k: "name" | "nationality" | "birth" | "stayStatus" | "office", v?: string, src = N_("외국인등록증")) => { if (v && !base[k]) { base[k] = v; fd0[k] = src; } };
    fill("name", pf.name); fill("nationality", pf.nationality); fill("birth", pf.birth); fill("stayStatus", pf.stayStatus);
    if (off) fill("office", officeTo(off), it.fromDoc?._office || N_("필요서류 확인"));
    if (it.jMeta && !base.jMeta) base.jMeta = it.jMeta as JMeta;
    if (it.jFacts && !base.jFacts) base.jFacts = it.jFacts;
    if (saved) {
      // 필요서류 폼에서 새로 적은 내용은 빈 칸에만 채운다(직접 고친 칸은 덮어쓰지 않음)
      const merged = { ...base, ...saved.input } as StatementInput;
      for (const k of ["s1", "s3", "s4", "s5", "s6", "stayStatus", "name", "nationality", "birth", "office", "jFacts"] as const) if (!merged[k] && base[k]) merged[k] = base[k];
      if (!merged.jMeta && base.jMeta) merged.jMeta = base.jMeta;
      const fd = { ...(saved.fromDoc || {}) };
      for (const [k, v] of Object.entries(fd0)) if (!saved.input[k as keyof StatementInput]) fd[k] = v;
      if (!needsFactMode(prep) && merged.mode !== "normal") merged.mode = "normal";
      if (needsFactMode(prep) && merged.mode === "normal") merged.mode = "facts_only";
      setSt({ ...saved, input: merged, fromDoc: fd, officeId: saved.officeId || (fd0.office ? it.officeId : undefined) });
    } else setSt({ input: base, edits: {}, lang: "ko", ack: false, fromDoc: fd0, officeId: off?.id });
  }, []);
  useEffect(() => { if (st) saveStmt(st); }, [st]);

  const idExtra = useMemo<IdExtra>(() => ({ arcNo: idX.arcNo, passportNo: idX.passportNo, sex: idX.sex, stayPeriod: idX.stayPeriod }), [idX]);
  const baseDoc = useMemo(() => (st ? composeStatement(p, st.input, idExtra) : null), [p, st, idExtra]);
  // AI 문장(LAW-AI-1201) — 실패·한도 초과면 기본 서식 그대로(입력 유지)
  // LAW-I18N-1201: AI 맥락·가드 말뭉치는 한국어여야 한다(벌금·기소유예 같은 처분 결과를 한국어로 대조) — 규칙 라벨을 한국어로 읽는다
  const aiOpts = useMemo(() => withLang("ko", () => {
    const ctx: string[] = [];
    const cs = selectedCases(p).map((c) => c.label);
    if (cs.length) ctx.push(`사건 유형(공식 죄명이 아닐 수 있음): ${cs.join(", ")}`); // i18n-ignore
    const stg = STAGE_LABEL[String(p.answers.stage || "")];
    if (stg) ctx.push(`현재 형사절차: ${stg} 중(사범심사 전 미리 준비하는 초안)`); // i18n-ignore
    if (isFinalOutcome(p)) ctx.push(`형사절차: 끝남 — 결과 ${optLabel("stage", p.answers.stage)}(판결·처분 내용은 문서의 고정 문단에 따로 적혀 있음)`); // i18n-ignore
    if (p.answers.dispute && p.answers.dispute !== "none") ctx.push("본인이 사실관계 일부 또는 전부를 다투고 있음"); // i18n-ignore
    // 판결문에서 불러와 사용자가 확인한 요지만(가림 처리) — 사건번호·원문 전체는 보내지 않는다
    const j = st?.input.jMeta;
    if (j && (j.charge || j.order)) ctx.push(maskSensitive(`판결 확인 내용(신청인이 확인함): ${[j.charge && `죄명 ${j.charge}`, j.order && `주문 ${j.order.split(/\n/)[0]}`, j.final && j.final.replace(/\(.*\)/, "")].filter(Boolean).join(" / ")}`).text.slice(0, 290)); // i18n-ignore
    const locked = paid ? undefined : pending ? N_("AI 작성본은 형사절차가 끝난 뒤 반성문 이용권을 결제하면 만들어집니다. 지금은 기본 서식 미리 준비 초안만 볼 수 있습니다.") : N_("AI 작성본은 반성문 이용권 결제 후 자동으로 만들어집니다. 지금은 기본 서식 초안만 볼 수 있습니다(위 ‘완성본 이용권’).");
    return { kind: "statement" as const, mode: st?.input.mode || "normal", context: ctx, names: { applicant: st?.input.name, aliases: idX.aliases, secrets: [idX.arcNo || "", idX.passportNo || ""] }, locked };
  }), [p, st?.input.mode, st?.input.name, st?.input.jMeta, idX, paid, pending]);
  const ai = useAiPolish(baseDoc, aiOpts, st?.ai, (a) => setSt((s) => (s ? { ...s, ai: a } : s)));
  // 직접 고친 문단을 반영(원래 문장이 바뀌면 그 수정은 버린다)
  const shownBase = ai.shown;
  const doc = useMemo(() => {
    if (!shownBase || !st) return null;
    const blocks: Block[] = shownBase.blocks.map((b, i) => (b.t === "p" && st.edits[`${i}:${b.text}`] !== undefined ? { ...b, text: st.edits[`${i}:${b.text}`], check: undefined } : b));
    // 수사·재판 중이면 '미리 준비 초안'(최종본 불가), 결제 전이면 '초안 — 결제 후 완성본'
    const watermark = pending ? WM_PENDING : paid ? undefined : WM_UNPAID;
    return { ...shownBase, blocks, watermark, draft: shownBase.draft || !!watermark };
  }, [shownBase, st, pending, paid]);
  // LAW-I18N-1201(보스 8758): 한국어 외 화면 — 한국어 제출본 + 같은 내용의 확인용 번역본. 번역은 결제 후·AI 작성이 끝난 뒤 자동.
  const L = getLang();
  const trNames = useMemo(() => ({ applicant: st?.input.name, aliases: idX.aliases, secrets: [idX.arcNo || "", idX.passportNo || ""] }), [st?.input.name, idX]);
  const trOpts = useMemo(() => ({
    kind: "statement" as const, lang: L, names: trNames, ready: !!paid && !pending && ai.settled,
    waitNote: !paid || pending ? undefined : t("AI가 한국어 제출본을 다 쓰면 확인용 번역을 바로 만듭니다."),
  }), [L, trNames, paid, pending, ai.settled]);
  const tr = useDocTranslation(doc, trOpts, st?.tr, (x) => setSt((s) => (s ? { ...s, tr: x } : s)));

  if (resume.gate) return <div className="rp" id="rp-top"><h1>{t("본인 반성문 쓰기")}</h1><Intro />{resume.note}{resume.gate}</div>;
  if (!st) return <div className="rp"><p>{t("불러오는 중…")}</p></div>;
  const I = st.input;
  const set = (k: keyof StatementInput, v: unknown) => setSt((s) => { if (!s) return s; const fd = { ...(s.fromDoc || {}) }; delete fd[k]; return { ...s, input: { ...s.input, [k]: v }, fromDoc: fd }; });
  const fromDoc = st.fromDoc || {};
  const okDoc = (k: string) => setSt((s) => { if (!s) return s; const fd = { ...(s.fromDoc || {}) }; delete fd[k]; return { ...s, fromDoc: fd }; });
  const unconfirmed = Object.keys(fromDoc);
  /** 1단계 결과 반영: 필요서류 답(이 기기 저장)과 반성문 칸 모두 */
  function applyIntake(o: IntakeOut) {
    const np = applyIntakeToPrep(p, o);
    savePrep(np); setP(np);
    const fd: Record<string, string> = {};
    const v: Partial<StatementInput> = {};
    const id = o.id;
    const name = id.nameKo && id.nameEn ? `${id.nameKo}(${id.nameEn})` : id.nameKo || id.nameEn;
    const idSrc = o.kinds.includes("passport") && !o.kinds.includes("arc") ? N_("여권") : N_("외국인등록증");
    if (name) { v.name = name; fd.name = idSrc; }
    if (id.nationality) { v.nationality = id.nationality; fd.nationality = idSrc; }
    if (id.birth) { v.birth = id.birth; fd.birth = idSrc; }
    if (id.stayStatus) { v.stayStatus = id.stayStatus; fd.stayStatus = idSrc; }
    const off = officeById(o.officeId);
    if (off) { v.office = officeTo(off); fd.office = o.src._office || N_("외국인등록증 뒷면"); }
    const j = o.judgment;
    let jm: JMeta | undefined;
    if (Object.keys(j).length) {
      jm = { ...(I.jMeta || {}) };
      for (const k of ["docType", "caseNo", "court", "date", "charge", "order", "final"] as const) if (j[k] !== undefined) jm[k] = j[k];
      if (j.facts !== undefined) { v.jFacts = j.facts; fd.jFacts = N_("판결문"); }
    }
    setSt((s) => (s ? { ...s, input: { ...s.input, ...v, ...(jm ? { jMeta: jm } : {}) }, fromDoc: { ...(s.fromDoc || {}), ...fd }, officeId: off ? off.id : s.officeId } : s));
    setIdX((x) => ({ ...x, ...(id.arcNo ? { arcNo: id.arcNo } : {}), ...(id.passportNo ? { passportNo: id.passportNo } : {}), ...(id.sex ? { sex: id.sex } : {}), ...(id.stayPeriod ? { stayPeriod: id.stayPeriod } : {}), aliases: [id.nameEn, id.nameKo, name].filter((n): n is string => !!n && n !== name) }));
    const n = Object.keys(fd).length + (jm ? 1 : 0);
    setDoneMsg(t("서류에서 읽은 값 {n}곳을 채웠습니다. 노란 표시가 붙은 칸을 확인해 주세요.", { n }));
    markChosen("intake.stmt"); setPhase("form");
    requestAnimationFrame(() => document.getElementById("rp-top")?.scrollIntoView({ block: "start" }));
  }
  const Mark = ({ k }: { k: string }) => (fromDoc[k] ? (
    <p className="rp-fromdoc" data-rp="from-doc" data-id={k}><span className="rp-chip">{t("{src}에서 읽음", { src: t(fromDoc[k]) })}</span> {t("맞는지 확인해 주세요.")}
      <button type="button" className="rp-btn sub" style={{ minHeight: 40, padding: "2px 12px", marginLeft: 6 }} onClick={() => okDoc(k)} data-rp="from-doc-ok">{t("맞아요")}</button></p>
  ) : null);
  const disp = p.situation === "disposition";
  const factMode = needsFactMode(p);
  const cases = selectedCases(p);
  const hasPrep = cases.length > 0 || !!p.answers.facts_admitted;
  const m = autoMeasures(p);
  const foreign = Q6.filter(([k]) => String(I[k] || "").split(/\n+/).some((l) => isForeign(l)));
  const gated = disp && !st.ack;
  const hasJ = hasJMeta(I.jMeta);
  // 등록번호·여권번호 뒷자리 가림(기본: 화면 미리보기만 가림, 문서는 전체)
  const maskNos = (d: Doc | null, on: boolean): Doc | null => (!d || !on ? d : { ...d, blocks: d.blocks.map((b) => (b.t === "kv" && idX.arcNo && b.k === "외국인등록번호" ? { ...b, v: maskTail(b.v, "arc") } : b.t === "kv" && idX.passportNo && b.k === "여권번호" ? { ...b, v: maskTail(b.v, "passport") } : b)) }); // i18n-ignore
  const previewDoc = maskNos(doc, maskPreview);
  const dlDoc = maskNos(doc, maskDoc);
  return (
    <div className="rp" id="rp-top">
      <nav className="rp-crumb"><a href={`/${getLang()}`}>{t("홈")}</a> &gt; <a href={langPath("/review-prep")}>{t("사범심사 준비 도구")}</a> &gt; {t("반성문")}</nav>
      <h1>{t("본인 반성문 쓰기")}</h1>
      <p className="rp-lead">{t("필요서류 확인에서 입력한 사실을 가져와 확인·수정한 뒤 한국어 반성문을 만듭니다. 입력하지 않은 사실은 문서에 들어가지 않습니다.")}</p>
      {resume.note}
      <Intro />
      <SampleGallery lang={getLang()} variant="one" only="statement-dui" />
      {phase === "intake" ? (
        <DocIntake page="stmt" selfName={I.name} onApply={(o) => { applyIntake(o); }} onSkip={() => { markChosen("intake.stmt"); setPhase("form"); }}
          already={(I.name || I.office) ? <p className="rp-banner ok" data-rp="intake-already">{t("필요서류 확인에서 올린 서류로 이미 채운 값이 있습니다")}{I.office ? t(" — 제출처: {v}", { v: I.office }) : ""}{I.name ? t(" · 이름: {v}", { v: I.name }) : ""}. {t("더 올릴 서류가 없으면 아래 ‘서류 없이 직접 입력하기’를 누르세요.")}</p> : undefined} />
      ) : <>
      <div className="rp-card rp-intake-bar" data-rp="intake-bar">
        <span><b>{t("1단계 서류 올리기")}</b> <span className="rp-small">{t("— 등록증·판결문 등을 올리면 아래 칸이 채워집니다")}</span></span>
        <button type="button" className="rp-btn sub" style={{ minHeight: 40, padding: "4px 12px" }} onClick={() => { setDoneMsg(""); setPhase("intake"); }} data-rp="intake-reopen">{t("서류 올리기")}</button>
      </div>
      {doneMsg && <p className="rp-banner ok" role="status" data-rp="intake-done">{doneMsg}</p>}
      {unconfirmed.length > 0 && <p className="rp-banner warn" data-rp="from-doc-pending">{t("2단계 — 서류에서 읽어 채운 칸 {n}곳을 확인해 주세요(‘맞아요’ 또는 직접 고치기). 확인 전에는 완성본을 내려받을 수 없습니다.", { n: unconfirmed.length })}</p>}
      <p className="rp-banner info">{t("관할 출입국이 요청한 서류를 우선 확인하세요. 반성문은 사정을 설명하는 서류이며 결과를 정하지 않습니다.")}</p>
      <p className="rp-small" data-rp="store-note">{t("입력은 이 기기(브라우저)에만 저장되며 마지막 수정 후 {n}일이 지나면 자동으로 지워집니다.", { n: KEEP_DAYS })} <button type="button" className="rp-btn sub" style={{ minHeight: 40, padding: "4px 12px" }} data-rp="clear-device" onClick={() => { if (confirm(t("이 기기에 저장된 입력을 모두 지울까요?"))) { clearApp(); location.reload(); } }}>{t("이 기기에서 지우기")}</button></p>

      {disp && (
        <>
          <UrgentPanel p={p} />
          <label className="rp-opt" style={{ margin: "10px 0" }}><input type="checkbox" data-rp="ack" checked={st.ack} onChange={(e) => setSt((s) => (s ? { ...s, ack: e.target.checked } : s))} /><span>{t("처분서 원본으로 처분 이름·기한을 확인했고, 상담 안내를 보았습니다.")}</span></label>
        </>
      )}

      {gated ? (
        <p className="rp-banner warn" data-rp="gated">{t("처분서 기한 확인을 먼저 해 주세요. 확인하면 반성문 작성 화면이 열립니다.")}</p>
      ) : (
        <>
          {pending && <p className="rp-banner warn" data-rp="pending-note">{t(PENDING_NOTE)} {t("문서는 ‘미리 준비 초안’으로만 만들 수 있습니다.")}</p>}
          {noticeButPending(p) && <div className="rp-banner urgent" data-rp="notice-pending"><p style={{ margin: 0 }}><b>{t(NOTICE_PENDING_NOTE)}</b></p><div className="rp-btns" style={{ margin: "8px 0 0" }}><a className="rp-btn" href={langPath("/urgent-consultation")}>{t("긴급 상담 안내")}</a></div></div>}
          <PayPanel pay={pay} need="stmt" pending={pending} />
          <section className="rp-card" data-rp="imported">
            <h2>{t("가져온 내용 확인")}</h2>
            {!hasPrep && <p className="rp-banner warn">{t("필요서류 확인에서 입력한 내용이 없습니다.")} <a href={langPath("/review-prep")}>{t("필요서류 확인")}</a>{t("을 먼저 하면 칸이 자동으로 채워집니다.")}</p>}
            <ul style={{ paddingLeft: 20, margin: 0 }}>
              {cases.length > 0 && <li>{t("사건 유형:")} {cases.map((c) => c.label).join(", ")}</li>}
              {!!p.answers.stage && <li>{t("형사절차 결과:")} {optLabel("stage", p.answers.stage)}</li>}
              {!!p.answers.dispute && <li>{t("사실관계:")} {optLabel("dispute", p.answers.dispute)}</li>}
              {[...m.recovery.done, ...m.prevention.done].map((tx, i) => <li key={i}>{t("확인된 조치:")} {tx}</li>)}
              {[...m.prevention.planned, ...m.recovery.planned].map((tx, i) => <li key={"p" + i}>{t("예정:")} {tx}</li>)}
            </ul>
            <p className="rp-small">{t("조치 문장은 필요서류 확인에서 고른 상태(완료·진행 중·예정)대로만 들어갑니다. 바꾸려면")} <a href={langPath("/review-prep?step=caseq")}>{t("사건별 질문")}</a>{t("에서 고쳐 주세요.")}</p>
          </section>

          {hasJ && (
            <section className="rp-card" data-rp="jmeta">
              <h2>{t("반영한 판결·처분 정보")}</h2>
              <ul style={{ paddingLeft: 20, margin: 0 }}>
                {([["docType", N_("문서 종류")], ["caseNo", N_("사건번호")], ["court", N_("법원·기관")], ["date", N_("선고(결정·처분)일")], ["charge", N_("죄명")], ["order", N_("주문")], ["final", N_("확정 여부")]] as const).map(([k, l]) => (I.jMeta?.[k] ? <li key={k}>{t(l)}: {I.jMeta[k]}</li> : null))}
              </ul>
              {!isFinalOutcome(p) && <p className="rp-banner warn" data-rp="jmeta-stage">{t("필요서류 확인의 형사절차 결과를 아직 고르지 않았거나 ‘진행 중’으로 골랐습니다. 판결·처분이 나왔다면")} <a href={langPath("/review-prep?step=basic")}>{t("형사절차 결과")}</a>{t("를 고쳐 주세요. 판결 사실은 ‘판결에서 인정된 사실’로만 따로 적히고, 본인이 인정한 문장으로 바뀌지 않습니다.")}</p>}
              <button type="button" className="rp-btn warn" onClick={() => setSt((s) => (s ? { ...s, input: { ...s.input, jMeta: undefined } } : s))} data-rp="jmeta-clear">{t("판결 정보 빼기")}</button>
            </section>
          )}

          {factMode && (
            <section className="rp-card" data-rp="mode">
              <h2>{t("형사절차가 아직 진행 중입니다 — 작성 방식 고르기")}</h2>
              <p className="rp-help">{t("수사·재판 중에는 혐의를 인정하는 문장을 자동으로 넣지 않고, 문서는 ‘미리 준비 초안’으로만 만듭니다. 작성 방식을 골라 주세요.")}</p>
              <div className="rp-opts">
                <label className="rp-opt"><input type="radio" name="rp-mode" data-mode="facts_only" checked={I.mode === "facts_only"} onChange={() => set("mode", "facts_only")} /><span>{t("본인이 확인한 사실만 작성")}</span></label>
                <label className="rp-opt"><input type="radio" name="rp-mode" data-mode="review_later" checked={I.mode === "review_later"} onChange={() => set("mode", "review_later")} /><span>{t("사실관계 정리 후 검토(초안만)")}</span></label>
              </div>
            </section>
          )}

          <section className="rp-card">
            <h2>{t("제출처와 본인 정보")}</h2>
            <JurisPicker compact officeId={st.officeId} src={fromDoc.office} onPick={(id) => { const o = OFFICES.find((x) => x.id === id); if (o) setSt((s) => { if (!s) return s; const fd = { ...(s.fromDoc || {}) }; delete fd.office; return { ...s, officeId: id, input: { ...s.input, office: officeTo(o) }, fromDoc: fd }; }); }} />
            {([["office", N_("제출처(예: ○○출입국·외국인사무소장)"), N_("비우면 '관할 출입국·외국인관서장'으로 적힙니다. 위에서 관서를 고르면 자동으로 채워집니다.")], ["name", N_("이름"), ""], ["nationality", N_("국적"), ""], ["birth", N_("생년월일"), ""], ["stayStatus", N_("체류자격"), ""], ["phone", N_("연락처(선택)"), ""]] as const).map(([k, l, h]) => (
              <div key={k} className={"rp-q" + (fromDoc[k] ? " rp-fromdoc-wrap" : "")} data-from-doc={fromDoc[k] ? k : undefined}><label htmlFor={`rp-s-${k}`}>{t(l)}</label>{h && <p className="rp-help">{t(h)}</p>}<input id={`rp-s-${k}`} type="text" value={String(I[k] || "")} onChange={(e) => set(k, e.target.value)} /><Mark k={k} /></div>
            ))}
            {(idX.arcNo || idX.passportNo || idX.sex || idX.stayPeriod) ? (
              <div className="rp-card" data-rp="id-mem" style={{ background: "#f8f9fa" }}>
                <b>{t("신분증에서 불러온 값(이 화면에만 있음)")}</b>
                <ul style={{ paddingLeft: 20, margin: "6px 0" }}>
                  {idX.arcNo && <li>{t("외국인등록번호:")} {maskPreview ? maskTail(idX.arcNo, "arc") : idX.arcNo}</li>}
                  {idX.passportNo && <li>{t("여권번호:")} {maskPreview ? maskTail(idX.passportNo, "passport") : idX.passportNo}</li>}
                  {idX.sex && <li>{t("성별:")} {idX.sex}</li>}
                  {idX.stayPeriod && <li>{t("체류기간:")} {idX.stayPeriod}</li>}
                </ul>
                <label className="rp-opt"><input type="checkbox" data-rp="mask-preview" checked={maskPreview} onChange={(e) => setMaskPreview(e.target.checked)} /><span>{t("화면 미리보기에서 번호 뒷자리 가리기")}</span></label>
                <label className="rp-opt" style={{ marginTop: 6 }}><input type="checkbox" data-rp="mask-doc" checked={maskDoc} onChange={(e) => setMaskDoc(e.target.checked)} /><span>{t("내려받는 문서에서도 번호 뒷자리 가리기(출력 뒤 직접 적기)")}</span></label>
                <p className="rp-small">{t("번호는 저장하지 않으므로 새로고침하거나 화면을 닫으면 사라집니다. 번호는 필수가 아닙니다.")}</p>
                <button type="button" className="rp-btn warn" onClick={() => setIdX({})} data-rp="id-mem-clear">{t("불러온 번호 지우기")}</button>
              </div>
            ) : <p className="rp-help">{t("외국인등록번호는 넣지 않아도 됩니다. 비워 두면 출력한 뒤 직접 적는 칸으로 나옵니다(1단계에서 등록증을 올리면 이 화면에서만 쓰고 저장하지 않습니다).")}</p>}
          </section>

          <section className="rp-card">
            <h2>{t("반성문 질문")}</h2>
            {L !== "ko" ? <p className="rp-banner info" data-rp="lang-note">{t("{lang}로 편하게 적으세요. AI가 한국어 제출본을 쓰고, 같은 내용을 {lang} 확인용 번역본으로 함께 드립니다(번역본은 제출용이 아닙니다).", { lang: LANG_NAME[L] })}</p> : <div className="rp-q">
              <label htmlFor="rp-lang">{t("입력한 언어")}</label>
              <select id="rp-lang" value={st.lang} onChange={(e) => setSt((s) => (s ? { ...s, lang: e.target.value } : s))}>
                <option value="ko">{t("한국어")}</option>
                <option value="other">{t("그 밖의 언어(한국어 문장은 직접 옮겨야 함)")}</option>
              </select>
              <p className="rp-help">{t("제출 문서는 한국어로 만들어집니다. 기본 서식에서는 한국어가 아닌 문장이 〔번역 필요〕로 표시되고, 미리보기의 ‘AI 작성본’은 한국어 문장으로 옮겨 씁니다(뜻이 같은지 꼭 확인).")}</p>
            </div>}
            {(isFinalOutcome(p) || hasJ || !!I.jFacts) && I.mode !== "review_later" && (
              <div className="rp-q"><label htmlFor="rp-s-jFacts">{t("판결에서 인정된 사실(요약)")}</label><p className="rp-help">{t("판결(처분)서가 인정한 사실입니다. 문서에는 ‘판결(처분)서에서 인정된 사실’로 따로 적히고, 아래 1)의 ‘내가 인정하거나 직접 확인한 사실’과 구분됩니다. AI 문장 다듬기에는 보내지 않습니다.")}</p><textarea id="rp-s-jFacts" value={I.jFacts} onChange={(e) => set("jFacts", e.target.value)} /><Mark k="jFacts" /></div>
            )}
            {Q6.map(([k, l, h, ph]) => (I.mode === "review_later" && (k === "s1" || k === "s2") ? null : (
              <div key={k} className="rp-q"><label htmlFor={`rp-s-${k}`}>{t(l)}</label>{h && <p className="rp-help">{t(h)}</p>}<textarea id={`rp-s-${k}`} rows={2} style={{ minHeight: 64 }} placeholder={t(ph)} value={String(I[k] || "")} onChange={(e) => set(k, e.target.value)} /><ExampleBox id={k} list={stmtEx(k)} value={I[k]} onInsert={(tx) => set(k, tx)} /></div>
            )))}
            <div className="rp-q"><label htmlFor="rp-s-writtenDate">{t("작성일(비우면 오늘 날짜)")}</label><input id="rp-s-writtenDate" type="text" placeholder={t("예: 2026년 12월 1일")} value={I.writtenDate} onChange={(e) => set("writtenDate", e.target.value)} /></div>
          </section>

          {L === "ko" && foreign.length > 0 && <p className="rp-banner warn" data-rp="foreign">{t("한국어가 아닌 문장이 있습니다({list}). 기본 서식에는 〔번역 필요〕로 표시됩니다. 미리보기의 ‘AI 작성본’이 한국어 문장으로 옮겨 쓰며, 직접 옮겨도 됩니다.", { list: foreign.map(([, l]) => l.slice(0, 2)).join(" ") })}</p>}
          <section data-rp="preview" ref={(el) => { ai.previewRef(el); tr.viewRef(el); }}>
            <h2>{t("미리보기")} {doc?.draft ? t("(초안)") : t("(최종본)")}</h2>
            {ai.top}
            {L !== "ko" && previewDoc ? (
              <DualDoc ko={previewDoc} tr={tr} trDoc={tr.buildFor(previewDoc)}
                lockedNote={pending ? t("확인용 번역본은 형사절차가 끝나고 반성문 이용권을 결제하면 완성본과 함께 만들어집니다.") : !paid ? t("확인용 번역본은 반성문 이용권 결제 후 AI 작성본과 함께 만들어집니다(추가 요금 없음).") : undefined}
                onEditKo={shownBase ? (i, text) => { const b = shownBase.blocks[i]; if (b && b.t === "p") setSt((s) => (s ? { ...s, edits: { ...s.edits, [`${i}:${b.text}`]: text } } : s)); } : undefined} />
            ) : <>
            <div className="rp-btns" style={{ marginTop: 0 }}>
              <button type="button" className="rp-btn sub" onClick={() => setEditing((x) => !x)} data-rp="edit-toggle">{editing ? t("고치기 끝") : t("문장 직접 고치기")}</button>
              {Object.keys(st.edits).length > 0 && <button type="button" className="rp-btn warn" onClick={() => setSt((s) => (s ? { ...s, edits: {} } : s))}>{t("고친 문장 되돌리기")}</button>}
            </div>
            {editing && shownBase ? (
              <div className="rp-card rp-edit">
                {shownBase.blocks.map((b, i) => (b.t === "p" ? (
                  <div key={i} className="rp-q"><textarea aria-label={t("문단 {i}", { i })} style={{ minHeight: 70 }} value={st.edits[`${i}:${b.text}`] ?? b.text} onChange={(e) => setSt((s) => (s ? { ...s, edits: { ...s.edits, [`${i}:${b.text}`]: e.target.value } } : s))} /></div>
                ) : b.t === "h" ? <h3 key={i}>{b.text}</h3> : null))}
              </div>
            ) : previewDoc && <DocView doc={previewDoc} />}
            </>}
            {L !== "ko" && Object.keys(st.edits).length > 0 && <div className="rp-btns"><button type="button" className="rp-btn warn" onClick={() => setSt((s) => (s ? { ...s, edits: {} } : s))}>{t("고친 문장 되돌리기")}</button></div>}
            {paid && !pending && unconfirmed.length > 0 ? (
              <p className="rp-banner warn" data-rp="dl-wait-confirm">{t("서류에서 읽어 채운 칸 {n}곳을 위에서 확인하면 완성본을 내려받을 수 있습니다.", { n: unconfirmed.length })}</p>
            ) : paid && !pending ? (
              <>
                <label className="rp-opt" style={{ margin: "14px 0" }}>
                  <input type="checkbox" data-rp="final" disabled={I.mode === "review_later"} checked={I.final && I.mode !== "review_later"} onChange={(e) => set("final", e.target.checked)} />
                  <span>{t("내용을 직접 읽고 사실과 같음을 확인했습니다(최종본으로 내려받기)")}{I.mode === "review_later" ? t(" — '사실관계 정리 후 검토'는 초안만 가능합니다") : ""}</span>
                </label>
                {Q6.some(([k]) => isExampleText(stmtEx(k), I[k])) && <p className="rp-banner warn" data-rp="ex-left-dl">{t("작성 예시 문장이 그대로 남은 칸이 있습니다. 내려받기 전에 본인의 실제 사실로 고쳐 주세요.")}</p>}
                <BundleCard paid />
                <p className="rp-banner warn" data-rp="refund-dl">{t("완성본(Word·PDF)을 내려받으면 디지털 콘텐츠 특성상 반성문 이용권은 환불되지 않습니다.")}</p>
                {dlDoc && (() => {
                  const beforeDl = async () => {
                    if (!paid.stmtUsed && !confirm(t(REFUND_CONFIRM))) return false;
                    try { await payApi("use_stmt", { orderId: paid.orderId, p4: paid.p4 }); if (!paid.stmtUsed) void pay.refresh(); return true; }
                    catch { alert(t("이용권을 확인하지 못했습니다. 잠시 뒤 다시 눌러 주세요.")); return false; }
                  };
                  const askClear = { onClear: () => { clearApp(); pauseSaving(); }, note: t("필요서류 확인·반성문·탄원 요청 기록이 함께 지워집니다.") };
                  if (L === "ko") return <Downloads doc={dlDoc} note={t("서명은 출력한 뒤 본인이 직접 합니다. 이 도구는 출입국에 자동으로 제출하지 않습니다.")} askClear={askClear} beforeDl={beforeDl} />;
                  const trDl = tr.buildFor(dlDoc);
                  const trReady = !!trDl && tr.pending === 0 && !tr.busy;
                  return (
                    <div className="rp-dl2" data-rp="dl2">
                      <div className="rp-card" data-rp="dl-ko"><b>{t("① 한국어 제출본 — 출입국에 내는 문서")}</b><Downloads doc={dlDoc} label={t("한국어 제출본")} note={t("서명은 출력한 뒤 본인이 직접 합니다. 이 도구는 출입국에 자동으로 제출하지 않습니다.")} askClear={askClear} beforeDl={beforeDl} /></div>
                      <div className="rp-card" data-rp="dl-tr"><b>{t("② {lang} 확인용 번역본 — 제출용 아님(함께 제공)", { lang: LANG_NAME[L] })}</b>
                        {trReady && trDl ? <Downloads doc={trDl} label={t("{lang} 확인용", { lang: LANG_NAME[L] })} note={t("내용을 이해하고 확인하는 용도입니다. 출입국에는 한국어 제출본만 내세요.")} askClear={askClear} beforeDl={beforeDl} />
                          : <p className="rp-help" data-rp="dl-tr-wait">{tr.busy ? t("확인용 번역을 만드는 중입니다(보통 10~30초).") : t("번역이 끝나면 여기에서 내려받을 수 있습니다.")}</p>}
                      </div>
                    </div>
                  );
                })()}
                {/* LAW-PAY-1202(보스 9074): 같은 묶음 — 내 상황 필요서류 목록 */}
                <ChecklistBundle p={p} />
              </>
            ) : (
              <div className="rp-card" data-rp="dl-locked">
                <b>{pending ? t("형사절차가 끝난 뒤 완성본을 받을 수 있습니다") : t("완성본(Word·PDF) 받기")}</b>
                <p className="rp-help" style={{ margin: "6px 0" }}>{pending ? t("지금은 위 미리보기(미리 준비 초안)만 볼 수 있습니다. 처분·판결이 나오면 필요서류 확인에서 형사절차 결과를 고친 뒤 이용권을 결제하세요.") : t("지금 보이는 것은 ‘초안 — 결제 후 완성본’ 미리보기입니다. 반성문 이용권을 결제하면 AI 작성본과 초안 표시 없는 완성본, 그리고 내 상황 필요서류 목록을 한 묶음으로 내려받을 수 있습니다.")}</p>
                {!pending && <a className="rp-btn" href="#rp-pay" data-rp="go-pay">{t("완성본 받기 — 이용권 결제")}</a>}
              </div>
            )}
          </section>
          <p><a className="rp-btn sub" href={langPath("/review-prep/petition")}>{t("다음: 탄원서 요청")}</a></p>
        </>
      )}
      </>}
    </div>
  );
}
