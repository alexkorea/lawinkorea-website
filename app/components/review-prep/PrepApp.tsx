"use client";
import "./rp.css";
import { useEffect, useMemo, useState } from "react";
import { RULES, evalCond, caseQuestionPlan, buildChecklist, needsVictimWarning, PETITION, TIER_LABEL, type PrepState, type Question, type Child, emptyPrep, EDU_Q, isCriminal, eduCards, childList, childName, childOpt, hiddenRoles, petitionLinks, selectedCases, isPending, noticeButPending } from "../../lib/review-prep/rules";
import { loadPrep, savePrep, clearAll, clearApp, appSavedAt, pauseSaving, KEEP_DAYS, sessionChosen, markChosen } from "../../lib/review-prep/store";
import { DocIntake } from "./DocIntake";
import Intro from "./Intro";
import { JurisPicker } from "./JurisPicker";
import { applyIntakeToPrep, intakeOf, confirmFromDoc } from "../../lib/review-prep/intake";
import { useResume } from "./Resume";
import { composeChecklist, isDisputed, PENDING_NOTE, NOTICE_PENDING_NOTE } from "../../lib/review-prep/compose";
import { Field, UrgentPanel, Downloads, StatusSelect } from "./ui";
import { t, N_, langPath, getLang, LANG_NAME } from "../../lib/review-prep/i18n";
import type { Doc } from "../../lib/review-prep/doc-model";

const BASIC = ["notice_title", "notice_received", "notice_attend", "notice_supplement_due", "notice_requested", "stay_status", "stay_expiry", "stage", "no_charge_kind", "pros_edu_cond", "fine_route", "police_end", "outcome_date", "prior_same", "prior_immig", "prior_detail"];
// LAW-PAY-1201 추가 A 체류 경력·생활 근거지(모든 국적) · 추가 8 사회 기여(모든 사건 공통, 해당 시 보강)
const STAYH = ["first_entry_year", "stay_years", "abroad_history", "abroad_detail", "family_in_korea", "family_left_home", "family_left_detail", "home_base", "home_base_detail"];
const CONTRIB = ["volunteer", "volunteer_org", "volunteer_period", "volunteer_count", "volunteer_when", "donation", "donation_org", "donation_period", "donation_amount"];
const FACTS = ["dispute", "facts_admitted", "facts_disputed", "facts_judgment", "victim_exists", "recovery_status", "recovery_detail", "correction_detail", "prevention_detail", "plan_detail"];
const DISP = ["disp_name", "disp_received", "disp_deadline", "notice_requested"];

type Step = "upload" | "situation" | "urgent" | "basic" | "cases" | "caseq" | "facts" | "stay" | "result";
const LABEL: Record<Step, string> = { upload: N_("서류 올리기"), situation: N_("상황"), urgent: N_("처분서 확인"), basic: N_("기본 정보"), cases: N_("사건 유형"), caseq: N_("사건별 질문"), facts: N_("사실·조치"), stay: N_("체류 사정"), result: N_("결과") };

export default function PrepApp() {
  const [p, setP] = useState<PrepState>(emptyPrep());
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<Step>("upload");
  const resume = useResume("app", appSavedAt, clearApp);
  useEffect(() => {
    const s = loadPrep();
    setP(s);
    setReady(true);
    const want = new URLSearchParams(location.search).get("step") as Step | null;
    // LAW-JURIS-1201 D: 1단계 = 서류 올리기. 이 탭에서 이미 지나갔으면(올렸거나 '직접 입력') 상황부터
    if (want && LABEL[want]) setStep(want);
    else if (sessionChosen("intake.prep")) setStep("situation");
  }, []);
  useEffect(() => { if (ready) savePrep(p); }, [p, ready]);

  const steps: Step[] = useMemo(() => ["upload", "situation", ...(p.situation === "disposition" ? (["urgent"] as Step[]) : []), "basic", "cases", "caseq", "facts", "stay", "result"], [p.situation]);
  const idx = steps.indexOf(step);
  const go = (d: number) => { const n = steps[Math.min(steps.length - 1, Math.max(0, idx + d))]; setStep(n); requestAnimationFrame(() => document.getElementById("rp-top")?.scrollIntoView({ block: "start" })); };
  const intake = intakeOf(p);
  const fromDoc = intake.fromDoc || {};
  // 답을 고치면 '서류에서 읽음' 표시를 지운다(확인한 것으로 본다). 교육 근거를 고르면 올린 교육 서류의 상태로 빈칸을 채운다.
  const setA = (id: string, v: unknown) => setP((s) => {
    let n: PrepState = confirmFromDoc({ ...s, answers: { ...s.answers, [id]: v } }, [id]);
    const ed = intakeOf(n).edu;
    if (id === "edu_basis" && ed && typeof v === "string" && ["court", "pros", "license", "voluntary"].includes(v)) {
      const a = { ...n.answers };
      const fd = { ...(intakeOf(n).fromDoc || {}) };
      const put = (k: string, x?: string) => { if (x && !a[k]) { a[k] = x; fd[k] = ed.src || N_("교육 서류"); } };
      put(`edu_${v}_status`, ed.status); put(`edu_${v}_name`, ed.name); put(`edu_${v}_date`, ed.date);
      n = { ...n, answers: a, intake: { ...intakeOf(n), fromDoc: fd } } as PrepState;
    }
    return n;
  });
  const okDoc = (ids: string[]) => setP((s) => confirmFromDoc(s, ids));
  const Mark = ({ id }: { id: string }) => (fromDoc[id] ? (
    <p className="rp-fromdoc" data-rp="from-doc" data-id={id}>
      <span className="rp-chip">{t("{src}에서 읽음", { src: t(fromDoc[id]) })}</span> {t("서류에서 읽은 답입니다 — 맞는지 확인해 주세요.")}
      <button type="button" className="rp-btn sub" style={{ minHeight: 40, padding: "2px 12px", marginLeft: 6 }} onClick={() => okDoc([id])} data-rp="from-doc-ok">{t("맞아요")}</button>
    </p>
  ) : null);
  // 선택지에도 조건(when)이 붙을 수 있다 — 예: '면허 관련 교육'은 교통 사건에서만
  const withOpts = (q: Question): Question => (q.options ? { ...q, options: q.options.filter((o) => evalCond(o.when, p)) } : q);
  const vis = (ids: string[]) => ids.filter((id) => RULES.questions[id] && evalCond(RULES.questions[id].when, p));
  const qs = (ids: string[]) => vis(ids).map((id) => (fromDoc[id]
    ? <div key={id} className="rp-fromdoc-wrap" data-from-doc={id}><Mark id={id} /><Field id={id} q={withOpts(RULES.questions[id])} value={p.answers[id]} onChange={(v) => setA(id, v)} /></div>
    : <Field key={id} id={id} q={withOpts(RULES.questions[id])} value={p.answers[id]} onChange={(v) => setA(id, v)} />));
  const toggle = (key: "offenses" | "immig" | "needs", id: string, on: boolean) =>
    setP((s) => ({ ...s, [key]: on ? [...new Set([...s[key], id])] : s[key].filter((x) => x !== id), ...(key === "needs" && id === "child" && on && !(s.children || []).length ? { children: [{}] } : {}) }));
  const nCases = p.offenses.length + p.immig.length;
  // 이 단계에 보이는, 아직 확인하지 않은 '서류에서 읽음' 답 — 확인해야 다음으로
  const stepIds: Partial<Record<Step, string[]>> = {
    situation: ["_situation"], urgent: vis(DISP), basic: vis(BASIC), facts: vis([...FACTS, ...CONTRIB]),
    caseq: vis([...(isCriminal(p) ? EDU_Q : []), ...caseQuestionPlan(p).flatMap((x) => x.ids)]),
    stay: [...vis(STAYH), ...p.needs.map((n) => `_need:${n}`)],
  };
  const unconfirmed = (stepIds[step] || []).filter((id) => fromDoc[id]);
  const afterIntake = (next: PrepState | null) => { markChosen("intake.prep"); if (next) setP(next); setStep("situation"); requestAnimationFrame(() => document.getElementById("rp-top")?.scrollIntoView({ block: "start" })); };

  return (
    <div className="rp" id="rp-top" data-ready={ready ? "1" : "0"}>
      <nav className="rp-crumb"><a href={"/" + getLang()}>{t("홈")}</a> &gt; <a href={langPath("/immigration-offense-review")}>{t("사범심사 안내")}</a> &gt; {t("준비 도구")}</nav>
      <h1>{t("사범심사 준비 도구 — 필요서류 확인")}</h1>
      <p className="rp-lead">{t("내 상황을 고르면 준비할 서류를 정리해 드립니다. 이어서 본인 반성문과 가족·지인 탄원서도 만들 수 있습니다.")}</p>
      <Intro />
      <div className="rp-tools">
        <a className="rp-tool" href={langPath("/review-prep")}><b>{t("① 필요서류 확인")}</b>{t("상황·사건 유형별 준비 서류")}</a>
        <a className="rp-tool" href={langPath("/review-prep/statement")}><b>{t("② 반성문 쓰기")}</b>{t("입력한 사실로 한국어 문서 만들기")}</a>
        <a className="rp-tool" href={langPath("/review-prep/petition")}><b>{t("③ 탄원서 요청")}</b>{t("작성자별 링크 보내기")}</a>
      </div>
      <p className="rp-banner info">{t("입력한 내용은 이 기기(브라우저)에만 저장되고 서버로 보내지 않습니다. 마지막 수정 후 {n}일이 지나면 자동으로 지워집니다. 올린 서류 파일·원문과 여권번호·외국인등록번호는 저장하지 않습니다.", { n: KEEP_DAYS })} <button type="button" className="rp-btn sub" style={{ minHeight: 40, padding: "4px 12px", marginLeft: 6 }} onClick={() => { if (confirm(t("이 기기에 저장된 입력을 모두 지울까요?"))) { clearAll(); setP(emptyPrep()); setStep("situation"); } }}>{t("이 기기에서 지우기")}</button></p>

      {resume.note}
      {resume.gate}
      {!resume.gate && <>
      <ol className="rp-steps" aria-label={t("진행 단계")}>{steps.map((s) => <li key={s} className={s === step ? "on" : ""}>{t(LABEL[s])}</li>)}</ol>
      {step !== "upload" && step !== "situation" && step !== "urgent" && <UrgentPanel p={p} />}

      {step === "upload" && (
        <div data-step="upload">
          <DocIntake page="prep" onApply={(o) => { afterIntake(applyIntakeToPrep(p, o)); }} onSkip={() => afterIntake(null)} />
        </div>
      )}

      {step === "situation" && (
        <section className="rp-card" data-step="situation">
          <h2>{t("지금 어떤 상황인가요?")}</h2>
          <Mark id="_situation" />
          <div className="rp-opts">
            {RULES.situations.map((o) => (
              <label key={o.v} className="rp-opt"><input type="radio" name="rp-situation" value={o.v} checked={p.situation === o.v} onChange={() => setP((s) => confirmFromDoc({ ...s, situation: o.v }, ["_situation"]))} /><span>{o.label}</span></label>
            ))}
          </div>
        </section>
      )}

      {step === "urgent" && (
        <section className="rp-card" data-step="urgent">
          <h2>{t("처분서에 적힌 내용부터 확인합니다")}</h2>
          <p className="rp-banner warn">{t("처분서를 받았다면 서류 준비보다")} <b>{t("처분 이름과 기한")}</b>{t("을 먼저 확인하고 상담을 받으세요.")} {t("아래 값은 처분서에 적힌 그대로 옮겨 적어 주세요(모르면 비워 두세요).")}</p>
          {qs(DISP)}
          <UrgentPanel p={p} />
        </section>
      )}

      {step === "basic" && (
        <section className="rp-card" data-step="basic">
          <h2>{t("통지·체류·형사절차 결과")}</h2>
          <p className="rp-help">{t("사범심사는 경찰 조사·검사 처분·법원 판결 등 형사절차가 모두 끝난 뒤 진행됩니다. 형사절차 결과는 받은 처분·판결 서류를 보고 골라 주세요.")}</p>
          {qs(BASIC)}
          {isPending(p) && <p className="rp-banner warn" data-rp="pending-note">{t(PENDING_NOTE)}</p>}
          {noticeButPending(p) && <NoticePending />}
        </section>
      )}

      {step === "cases" && (
        <section className="rp-card" data-step="cases">
          <h2>{t("어떤 일과 관련되어 있나요? (여러 개 선택)")}</h2>
          <p className="rp-help">{t("아래 이름은 상황을 고르기 위한 분류이며 공식 죄명과 다를 수 있습니다.")}</p>
          {RULES.categories.filter((c) => c.id !== "immigration").map((c) => (
            <div key={c.id}>
              <h3>{c.label}</h3>
              <div className="rp-opts">
                {RULES.offenses.filter((o) => o.category === c.id).map((o) => (
                  <label key={o.id} className="rp-opt"><input type="checkbox" data-offense={o.id} checked={p.offenses.includes(o.id)} onChange={(e) => toggle("offenses", o.id, e.target.checked)} /><span>{o.label}</span></label>
                ))}
              </div>
            </div>
          ))}
          <h3>{t("출입국·체류 위반 (함께 선택 가능)")}</h3>
          <div className="rp-opts">
            {RULES.immigration_violations.map((o) => (
              <label key={o.id} className="rp-opt"><input type="checkbox" data-offense={o.id} checked={p.immig.includes(o.id)} onChange={(e) => toggle("immig", o.id, e.target.checked)} /><span>{o.label}</span></label>
            ))}
          </div>
          <h3>{t("그 밖에")}</h3>
          <div className="rp-opts">
            <label className="rp-opt"><input type="checkbox" data-offense="unknown_name" checked={p.offenses.includes("unknown_name")} onChange={(e) => toggle("offenses", "unknown_name", e.target.checked)} /><span>{t("죄명을 모르겠어요")}</span></label>
            <label className="rp-opt"><input type="checkbox" data-offense="other" checked={p.offenses.includes("other")} onChange={(e) => toggle("offenses", "other", e.target.checked)} /><span>{t("기타")}</span></label>
          </div>
          {p.offenses.includes("other") && <div className="rp-q"><label htmlFor="rp-other">{t("기타 — 어떤 일인지 짧게")}</label><input id="rp-other" type="text" value={p.otherText || ""} onChange={(e) => setP((s) => ({ ...s, otherText: e.target.value }))} /></div>}
        </section>
      )}

      {step === "caseq" && (
        <section data-step="caseq">
          <h2>{t("사건별 추가 질문")}</h2>
          {needsVictimWarning(p) && <p className="rp-banner urgent" data-rp="victim-warning">{PETITION.victim_warning}</p>}
          {!nCases && <p className="rp-banner warn">{t("사건 유형을 고르지 않았습니다. 앞 단계에서 고르거나 '죄명을 모르겠어요'를 선택해 주세요.")}</p>}
          {isCriminal(p) && (
            <div className="rp-card" data-rp="edu-block">
              <h3>{t("교육·명령 — 먼저 판결문·통지서를 확인하세요")}</h3>
              <p className="rp-help">{t("교육을 먼저 고르지 마세요. 판결문·처분통지서·면허 처분 통지서에 교육이나 명령이 적혀 있는지부터 확인하고, 적힌 근거대로 고릅니다. 예약만 한 것과 이수한 것은 다른 상태로 고릅니다.")}</p>
              {qs(EDU_Q.slice(0, 1))}
              {p.answers.edu_src === "not_checked" && <p className="rp-banner warn" data-rp="edu-check-first">{t("판결문의 '주문', 공소청(옛 검찰청) 처분통지의 '조건', 면허 처분 통지서를 먼저 확인한 뒤 아래를 고르는 것이 정확합니다. 모르면 '모름'을 고르세요.")}</p>}
              {qs(EDU_Q.slice(1))}
            </div>
          )}
          {caseQuestionPlan(p).map(({ c, ids, shared }) => (
            <div key={c.id} className="rp-card" data-case={c.id}>
              <h3>{c.label}</h3>
              {shared.length > 0 && <p className="rp-help">{t("앞에서 답한 질문 {n}개는 다시 묻지 않습니다.", { n: shared.length })}</p>}
              {qs(ids)}
              {ids.length === 0 && <p className="rp-help">{t("앞 사건에서 같은 질문에 모두 답했습니다.")}</p>}
            </div>
          ))}
        </section>
      )}

      {step === "facts" && (
        <section className="rp-card" data-step="facts">
          <h2>{t("사실관계와 이미 한 조치")}</h2>
          <p className="rp-help">{t("이미 한 일과 앞으로 할 일을 나눠 적어 주세요. 하지 않은 일을 한 것처럼 적으면 오히려 불리할 수 있습니다.")}</p>
          {qs(FACTS)}
          <div className="rp-card" data-rp="contrib">
            <h3 style={{ marginTop: 0 }}>{t("사회 기여 자료")} <span className="rp-tier support">{t("해당 시 보강")}</span></h3>
            <p className="rp-help">{t("실제로 한 활동만 적어 주세요. 사건 이후 시작했다면 그 사실 그대로 적힙니다. 금액은 문서에만 입력한 그대로 들어갑니다.")}</p>
            {victimCase(p) && <p className="rp-banner info" data-rp="contrib-victim">{t("봉사·기부는 피해 회복을 대신하지 않습니다. 피해 회복(배상·합의 등)은 위 칸에 따로 적어 주세요.")}</p>}
            {qs(CONTRIB)}
          </div>
        </section>
      )}

      {step === "stay" && (
        <section className="rp-card" data-step="stay">
          <h2>{t("한국에 계속 있어야 하는 구체적인 사정")}</h2>
          <div className="rp-card" data-rp="stay-history">
            <h3 style={{ marginTop: 0 }}>{t("체류 경력과 생활 근거지")}</h3>
            <p className="rp-help">{t("한국에서 얼마나 오래 살았는지, 가족이 어디에 있는지, 본국에 돌아갈 생활 근거지가 있는지를 적습니다. 입력한 내용만 반성문 ‘체류 유지 요청’에 들어갑니다. 출입국 기록은 출입국에서 직접 확인하므로 따로 발급할 필요가 없습니다.")}</p>
            {qs(STAYH)}
          </div>
          <p className="rp-help">{t("'자녀가 있다'에서 끝내지 말고, 누가 어떤 도움에 기대고 있는지, 출국하면 무엇이 바뀌는지 적어 주세요.")}</p>
          <div className="rp-opts">
            {RULES.stay_needs.map((n) => <label key={n.id} className="rp-opt"><input type="checkbox" data-need={n.id} checked={p.needs.includes(n.id)} onChange={(e) => toggle("needs", n.id, e.target.checked)} /><span>{n.label}</span></label>)}
          </div>
          {p.needs.filter((n) => fromDoc[`_need:${n}`]).map((n) => <Mark key={n} id={`_need:${n}`} />)}
          {p.needs.includes("child") && <Children p={p} setP={setP} />}
          {p.needs.filter((nid) => !RULES.stay_needs.find((x) => x.id === nid)?.per_child).map((nid) => {
            const n = RULES.stay_needs.find((x) => x.id === nid);
            return (
              <div key={nid} className="rp-card" data-need-q={nid}>
                <h3>{n?.label}</h3>
                {Object.entries(RULES.stay_need_questions).map(([k, label]) => (
                  <div key={k} className="rp-q">
                    <label htmlFor={`rp-need-${nid}-${k}`}>{label}</label>
                    <textarea id={`rp-need-${nid}-${k}`} style={{ minHeight: 60 }} value={p.needAnswers[nid]?.[k] || ""} onChange={(e) => setP((s) => ({ ...s, needAnswers: { ...s.needAnswers, [nid]: { ...(s.needAnswers[nid] || {}), [k]: e.target.value } } }))} />
                  </div>
                ))}
              </div>
            );
          })}
        </section>
      )}

      {step === "result" && <Result p={p} setP={setP} />}

      {unconfirmed.length > 0 && <p className="rp-banner warn" data-rp="from-doc-pending">{t("서류에서 읽은 답 {n}개를 확인해 주세요(‘맞아요’를 누르거나 직접 고치면 됩니다).", { n: unconfirmed.length })}</p>}
      {step !== "upload" && (
      <div className="rp-btns rp-sticky">
        {idx > 0 && <button type="button" className="rp-btn sub" onClick={() => go(-1)} data-rp="prev">{t("이전")}</button>}
        {step !== "result" && <button type="button" className="rp-btn" onClick={() => go(1)} disabled={(step === "situation" && !p.situation) || unconfirmed.length > 0} data-rp="next">{steps[idx + 1] === "result" ? t("결과 보기") : t("다음")}</button>}
      </div>
      )}
      </>}
    </div>
  );
}

type SetP = (f: (s: PrepState) => PrepState) => void;
// 피해자가 있는 사건 — 봉사·기부가 피해 회복을 대신하지 않는다는 안내(보스 8775)
const victimCase = (p: PrepState) => ["person", "property"].includes(String(p.answers.victim_exists || "")) || selectedCases(p).some((c) => c.no_victim_contact || (c.groups || []).some((g) => ["harm", "protect", "accident", "money", "fraudx"].includes(g)));
// 출입국 연락을 받았는데 '수사·재판 중'(모순) — 통지서 먼저 확인·긴급 상담(보스 8764 4)
function NoticePending() {
  return (
    <div className="rp-banner urgent" data-rp="notice-pending">
      <p style={{ margin: 0 }}><b>{t(NOTICE_PENDING_NOTE)}</b></p>
      <div className="rp-btns" style={{ margin: "8px 0 0" }}><a className="rp-btn" href={langPath("/urgent-consultation")}>{t("긴급 상담 안내")}</a></div>
    </div>
  );
}
const CHILD_ORDER = ["label", "age", "school", "school_event", "lives_with", "main_carer", "my_care", "special", "if_leave"];

// 자녀별 반복 입력 — 국내 재학 → 누구와 거주 → 본인이 맡는 돌봄 → 출국 시 변화
function Children({ p, setP }: { p: PrepState; setP: SetP }) {
  const kids = p.children || [];
  const max = RULES.children.max || 8;
  const setK = (i: number, key: string, v: unknown) => setP((s) => { const k = [...(s.children || [])]; k[i] = { ...(k[i] || {}), [key]: v }; return { ...s, children: k }; });
  const add = () => setP((s) => ({ ...s, children: [...(s.children || []), {}] }));
  const del = (i: number) => setP((s) => ({ ...s, children: (s.children || []).filter((_, j) => j !== i) }));
  return (
    <div className="rp-card" data-rp="children">
      <h3>{t("자녀별로 적어 주세요")}</h3>
      <p className="rp-help">{t("자녀마다 따로 — 한국에서 학교·어린이집에 다니는지 → 누구와 사는지 → 내가 맡는 돌봄 → 내가 출국하면 생기는 변화. 재학증명서·돌봄 자료가 자녀별로 나옵니다.")}</p>
      {kids.map((k, i) => (
        <fieldset key={i} className="rp-card" data-child={i} style={{ background: "#f8fafc" }}>
          <legend style={{ fontWeight: 700, padding: "0 6px" }}>{t("자녀 {n}", { n: i + 1 })}</legend>
          {CHILD_ORDER.filter((key) => RULES.children.questions[key] && evalCond(RULES.children.questions[key].when, p, k)).map((key) => (
            <Field key={key} id={`child${i}-${key}`} q={RULES.children.questions[key]} value={k[key]} onChange={(v) => setK(i, key, v)} />
          ))}
          <button type="button" className="rp-btn warn" style={{ minHeight: 44 }} onClick={() => del(i)} data-rp="child-del">{t("자녀 {n} 지우기", { n: i + 1 })}</button>
        </fieldset>
      ))}
      {kids.length < max && <button type="button" className="rp-btn sub" onClick={add} data-rp="child-add">{t("자녀 추가")}</button>}
    </div>
  );
}

// 사건 + 체류 사정 결합 요약 — 사건 이후 달라진 것과 출국하면 생기는 영향을 한 화면에
function Combined({ p }: { p: PrepState }) {
  const cards = eduCards(p);
  const cases = selectedCases(p);
  const a = p.answers;
  const changed: string[] = [];
  if (cards.length) changed.push(t("교육·명령: {list}", { list: cards.map((c) => `${c.userName || c.program}(${c.status})`).join(", ") }));
  if (Array.isArray(a.veh_access) && (a.veh_access as string[]).includes("company")) changed.push(t("회사차: 배차 제외·열쇠 반환·직무 변경 확인서"));
  if (a.veh_sale === "transferred") changed.push(t("본인 차: 이전등록·인도 완료 자료"));
  if (a.veh_sale === "contract") changed.push(t("본인 차: 매각 진행 중(이전등록 전)"));
  if (Array.isArray(a.commute) && (a.commute as string[]).length) changed.push(t("운전 대신 쓰는 출퇴근 수단 기록"));
  const kids = childList(p);
  const impact: string[] = kids.map((k, i) => t("자녀 {name}: {info}", { name: childName(k, i), info: [k.school && childOpt("school", k.school), Array.isArray(k.my_care) && (k.my_care as string[]).length ? t("내가 맡는 돌봄 {care}", { care: childOpt("my_care", k.my_care) }) : ""].filter(Boolean).join(" · ") || t("입력 필요") }));
  for (const nid of p.needs) { const n = RULES.stay_needs.find((x) => x.id === nid); if (n && !n.per_child) impact.push(n.label); }
  if (!cases.length && !impact.length) return null;
  return (
    <div className="rp-card" data-rp="combined">
      <h3 style={{ marginTop: 0 }}>{t("한눈에 보기 — 사건 이후 달라진 것 + 출국하면 생기는 영향")}</h3>
      <p className="rp-help">{t("출입국 담당자가 확인하는 것은 사건 이후 무엇이 실제로 달라졌는지, 그리고 출국하면 누구에게 어떤 영향이 생기는지입니다.")}</p>
      <div className="rp-two">
        <div><b>{t("사건 이후 달라진 것")}</b>{cases.length ? <span className="rp-small"> ({cases.map((c) => c.label).join(", ")})</span> : null}<ul>{(changed.length ? changed : [t("아래 사건별 서류에서 실제로 한 조치를 확인하세요")]).map((tx) => <li key={tx}>{tx}</li>)}</ul></div>
        <div><b>{t("출국하면 생기는 영향")}</b><ul>{(impact.length ? impact : [t("체류 사정을 입력하지 않았습니다")]).map((tx) => <li key={tx} data-rp="impact">{tx}</li>)}</ul></div>
      </div>
    </div>
  );
}

function Result({ p, setP }: { p: PrepState; setP: SetP }) {
  const secs = buildChecklist(p);
  const doc = composeChecklist(p);
  const docKo = composeChecklist(p, "ko");
  const docTr: Doc = { ...composeChecklist(p, getLang()), lang: getLang(), banner: `${t("확인용 번역 — 서류를 낼 때는 한국어 목록을 쓰세요")} (확인용 번역)` };
  const cards = eduCards(p);
  const links = petitionLinks(p);
  const hide = hiddenRoles(p);
  const roleNames = PETITION.roles.filter((r) => !hide.includes(r.id)).map((r) => r.label).join("·");
  const notice = secs.filter((s) => s.id === "notice");
  const rest = secs.filter((s) => s.id !== "notice" && s.id !== "criminal_ref");
  const refSec = secs.filter((s) => s.id === "criminal_ref");
  const allRows = secs.filter((s) => s.id !== "criminal_ref").flatMap((s) => s.rows);
  const heldN = allRows.filter((r) => r.held).length;
  const todoN = allRows.length - heldN;
  const Sec = (s: (typeof secs)[number]) => s.rows.length > 0 && (
        <div key={s.id} className="rp-sec" data-sec={s.id}>
          <h3>{s.title}</h3>
          {s.rows.map((r) => (
            <div key={r.key} className="rp-row" data-doc={r.doc} data-tier={r.tier} data-held={r.held ? "1" : undefined}>
              <div className="nm"><span className={`rp-tier ${r.tier}`}>{TIER_LABEL[r.tier]}</span>{r.name}{r.held ? <span className="rp-chip held" data-rp="held">{t("보유(올림)")}</span> : <span className="rp-chip todo" data-rp="todo">{t("준비할 것")}</span>}</div>
              <dl>
                <dt>{t("입증할 사실")}</dt><dd>{r.proves}</dd>
                <dt>{t("발급·확보 방법")}</dt><dd>{r.how}</dd>
                {r.alt && (<><dt>{t("대체자료")}</dt><dd>{r.alt}</dd></>)}
                {r.use && (<><dt>{t("활용")}</dt><dd>{r.use}</dd></>)}
                <dt>{t("상태")}</dt><dd data-rp="status">{r.status}{r.tier !== "notice" && r.missing ? <span className="rp-chip" data-rp="missing">{t("증빙 미확보")}</span> : null}{r.held ? <span className="rp-small"> — {t("올린 파일은 저장하지 않았으니 원본·사본을 따로 챙기세요")}</span> : null}</dd>
              </dl>
              <StatusSelect label={t("상태 바꾸기")} value={r.statusV} onChange={(v) => setP((st) => ({ ...st, docStatus: { ...st.docStatus, [r.key]: v } }))} />
            </div>
          ))}
        </div>
      );
  return (
    <section data-step="result">
      {isPending(p) && <p className="rp-banner warn" data-rp="pending-note"><b>{t(PENDING_NOTE)}</b> {t("아래 목록과 문서는 ‘미리 준비 초안’입니다.")}</p>}
      {noticeButPending(p) && <NoticePending />}
      <h2>{t("준비할 서류")}</h2>
      <JurisPicker officeId={intakeOf(p).officeId} src={intakeOf(p).fromDoc?._office} compact onPick={(id, area) => setP((s) => { const it = intakeOf(s); const fd = { ...(it.fromDoc || {}) }; delete fd._office; return { ...s, intake: { ...it, officeId: id, area: area || it.area, fromDoc: fd } } as PrepState; })} />
      {heldN > 0 && <p className="rp-banner ok" data-rp="held-summary">{t("올린 서류로")} <b>{t("보유(올림) {n}개", { n: heldN })}</b>{t("를 체크했습니다.")} {t("나머지")} <b>{t("준비할 것 {n}개", { n: todoN })}</b>{t("만 준비하면 됩니다(원본은 따로 챙기세요).")}</p>}
      <p className="rp-banner info"><b>{t("관할 출입국이 요청한 서류를 우선 확인하세요.")}</b> {t("아래 목록은 입력한 내용으로 정리한 준비 안내이며, 서류를 낸다고 결과가 정해지지는 않습니다.")}</p>
      {notice.map(Sec)}
      {isDisputed(p) && <p className="rp-banner warn" data-rp="disputed">{t("혐의(사실관계)를 다투는 중입니다 — 서류와 문서에는 확인된 사실만 적고, 인정하는 표현은 자동으로 넣지 않습니다. 교육·상담은 참석 사실만 표시합니다.")}</p>}
      <Combined p={p} />
      {cards.length > 0 && (
        <div className="rp-sec" data-sec="edu">
          <h3>{t("교육·명령 카드")}</h3>
          {cards.map((c) => (
            <div key={c.key} className="rp-row" data-edu={c.key} data-edu-status={c.statusV}>
              <div className="nm"><span className="rp-tier core">{c.kindLabel}</span>{c.userName || c.program}</div>
              <dl>
                <dt>{t("프로그램명")}</dt><dd>{c.program}{c.userName && c.userName !== c.program ? " " + t("(입력: {name})", { name: c.userName }) : ""}</dd>
                <dt>{t("대상")}</dt><dd>{c.target}</dd>
                <dt>{t("신청·확인처")}</dt><dd>{c.userOrg ? <>{c.userOrg}<br /><span className="rp-small">{t("안내: {where}", { where: c.where })}</span></> : c.where}</dd>
                <dt>{t("확보할 증빙")}</dt><dd>{c.evidence}{c.certNote && <><br /><b data-rp="cert-ask">{c.certNote}</b></>}</dd>
                <dt>{t("이행 상태")}</dt><dd data-rp="edu-status">{c.status}{c.date ? ` · ${c.date}` : ""}{c.disputed ? " · " + t("참석 사실만 표시") : ""}{c.statusV === "reserved" || !c.statusV ? <span className="rp-chip" data-rp="missing"> {t("미확보")}</span> : null}</dd>
              </dl>
            </div>
          ))}
        </div>
      )}
      <p className="rp-small">{t("우선순위:")} <span className="rp-tier notice">{TIER_LABEL.notice}</span><span className="rp-tier core">{TIER_LABEL.core}</span><span className="rp-tier support">{TIER_LABEL.support}</span> · <span className="rp-chip">{t("미확보")}</span> = {t("아직 증빙이 없는 자료")}</p>
      {rest.map(Sec)}
      {refSec.length > 0 && refSec[0].rows.length > 0 && (
        <div className="rp-ref" data-rp="criminal-ref">
          <p className="rp-help" style={{ margin: "14px 0 0" }}>{t("아래는 지금 진행 중인 수사·재판에서 쓰는 서류입니다.")} <b>{t("사범심사 제출 서류 목록이 아닙니다.")}</b></p>
          {refSec.map(Sec)}
        </div>
      )}
      {(links.length > 0 || hide.length > 0) && (
        <div className="rp-card" data-rp="links-panel">
          <h3 style={{ marginTop: 0 }}>{t("같은 답을 문서에 연결")}</h3>
          <ul>
            {p.answers.veh_sale === "transferred" && <li>{t("차량 이전등록·인도 완료")} → <b>{t("본인 반성문")}</b> {t("'재발방지 조치'")}</li>}
            {links.map((l) => <li key={l.role + l.stmt} data-link={l.role}>{l.stmt} → <b>{t("{role} 탄원서", { role: PETITION.roles.find((r) => r.id === l.role)?.label })}</b>: {l.ask}</li>)}
          </ul>
          {hide.length > 0 && <p className="rp-banner urgent" data-rp="victim-hidden">{PETITION.victim_hidden_note}</p>}
        </div>
      )}
      <h2>{t("목록 내려받기")}</h2>
      {getLang() === "ko" ? <Downloads doc={doc} askClear={{ onClear: () => { clearApp(); pauseSaving(); } }} /> : (
        // LAW-I18N-1201: 한국어 목록(상담·제출 준비용) + 화면 언어 목록(확인용) — 규칙 사전으로 만든 같은 구조(문단 수 같음)
        <div className="rp-dl2" data-rp="dl2">
          <div className="rp-card" data-rp="dl-ko"><b>{t("① 한국어 목록 — 상담·서류 발급 때 보여 주는 용")}</b><Downloads doc={docKo} label={t("한국어 목록")} askClear={{ onClear: () => { clearApp(); pauseSaving(); } }} /></div>
          <div className="rp-card" data-rp="dl-tr"><b>{t("② {lang} 목록 — 확인용", { lang: LANG_NAME[getLang()] })}</b><Downloads doc={docTr} label={t("{lang} 목록", { lang: LANG_NAME[getLang()] })} askClear={{ onClear: () => { clearApp(); pauseSaving(); } }} /></div>
        </div>
      )}
      <h2>{t("다음 단계")}</h2>
      <div className="rp-tools">
        <a className="rp-tool" href={langPath("/review-prep/statement")} data-rp="to-statement"><b>{t("반성문 쓰기")}</b>{t("지금 입력한 사실을 가져와 확인·수정합니다")}</a>
        <a className="rp-tool" href={langPath("/review-prep/statement#import")} data-rp="to-statement-import"><b>{t("판결문으로 이어 쓰기(선택)")}</b>{t("판결문·약식명령·처분결과 서류가 있으면 반성문 화면에서 불러와 칸 채우기를 도울 수 있습니다. 없어도 됩니다 — 파일은 서버로 보내지 않습니다")}</a>
        <a className="rp-tool" href={langPath("/review-prep/petition")} data-rp="to-petition"><b>{t("탄원서 요청")}</b>{t("{roles}에게 링크 보내기", { roles: roleNames })}</a>
      </div>
    </section>
  );
}
