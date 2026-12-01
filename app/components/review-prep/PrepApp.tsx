"use client";
import "./rp.css";
import { useEffect, useMemo, useState } from "react";
import { RULES, evalCond, caseQuestionPlan, buildChecklist, needsVictimWarning, PETITION, TIER_LABEL, type PrepState, emptyPrep } from "../../lib/review-prep/rules";
import { loadPrep, savePrep, clearAll } from "../../lib/review-prep/store";
import { composeChecklist } from "../../lib/review-prep/compose";
import { Field, UrgentPanel, Downloads, StatusSelect } from "./ui";

const BASIC = ["notice_title", "notice_received", "notice_attend", "notice_supplement_due", "notice_requested", "stay_status", "stay_expiry", "stage", "crim_result", "crim_final", "prior_same", "prior_immig", "prior_detail"];
const FACTS = ["dispute", "facts_admitted", "facts_disputed", "facts_judgment", "victim_exists", "recovery_status", "recovery_detail", "correction_detail", "prevention_detail", "plan_detail"];
const DISP = ["disp_name", "disp_received", "disp_deadline", "notice_requested"];

type Step = "situation" | "urgent" | "basic" | "cases" | "caseq" | "facts" | "stay" | "result";
const LABEL: Record<Step, string> = { situation: "상황", urgent: "처분서 확인", basic: "기본 정보", cases: "사건 유형", caseq: "사건별 질문", facts: "사실·조치", stay: "체류 사정", result: "결과" };

export default function PrepApp() {
  const [p, setP] = useState<PrepState>(emptyPrep());
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<Step>("situation");
  useEffect(() => {
    const s = loadPrep();
    setP(s);
    setReady(true);
    const want = new URLSearchParams(location.search).get("step") as Step | null;
    if (want && LABEL[want]) setStep(want);
  }, []);
  useEffect(() => { if (ready) savePrep(p); }, [p, ready]);

  const steps: Step[] = useMemo(() => ["situation", ...(p.situation === "disposition" ? (["urgent"] as Step[]) : []), "basic", "cases", "caseq", "facts", "stay", "result"], [p.situation]);
  const idx = steps.indexOf(step);
  const go = (d: number) => { const n = steps[Math.min(steps.length - 1, Math.max(0, idx + d))]; setStep(n); requestAnimationFrame(() => document.getElementById("rp-top")?.scrollIntoView({ block: "start" })); };
  const setA = (id: string, v: unknown) => setP((s) => ({ ...s, answers: { ...s.answers, [id]: v } }));
  const qs = (ids: string[]) => ids.filter((id) => RULES.questions[id] && evalCond(RULES.questions[id].when, p)).map((id) => <Field key={id} id={id} q={RULES.questions[id]} value={p.answers[id]} onChange={(v) => setA(id, v)} />);
  const toggle = (key: "offenses" | "immig" | "needs", id: string, on: boolean) => setP((s) => ({ ...s, [key]: on ? [...new Set([...s[key], id])] : s[key].filter((x) => x !== id) }));
  const nCases = p.offenses.length + p.immig.length;

  return (
    <div className="rp" id="rp-top" data-ready={ready ? "1" : "0"}>
      <nav className="rp-crumb"><a href="/ko">홈</a> &gt; <a href="/ko/immigration-offense-review">사범심사 안내</a> &gt; 준비 도구</nav>
      <h1>사범심사 준비 도구 — 필요서류 확인</h1>
      <p className="rp-lead">내 상황을 고르면 준비할 서류를 정리해 드립니다. 이어서 본인 반성문과 가족·지인 탄원서도 만들 수 있습니다.</p>
      <div className="rp-tools">
        <a className="rp-tool" href="/ko/review-prep"><b>① 필요서류 확인</b>상황·사건 유형별 준비 서류</a>
        <a className="rp-tool" href="/ko/review-prep/statement"><b>② 반성문 쓰기</b>입력한 사실로 한국어 문서 만들기</a>
        <a className="rp-tool" href="/ko/review-prep/petition"><b>③ 탄원서 요청</b>작성자별 링크 보내기</a>
      </div>
      <p className="rp-banner info">입력한 내용은 이 기기(브라우저)에만 저장되고 서버로 보내지 않습니다. 여권번호·외국인등록번호나 판결문·진료기록 원본은 넣지 마세요. <button type="button" className="rp-btn sub" style={{ minHeight: 40, padding: "4px 12px", marginLeft: 6 }} onClick={() => { if (confirm("이 기기에 저장된 입력을 모두 지울까요?")) { clearAll(); setP(emptyPrep()); setStep("situation"); } }}>이 기기에서 지우기</button></p>

      <ol className="rp-steps" aria-label="진행 단계">{steps.map((s) => <li key={s} className={s === step ? "on" : ""}>{LABEL[s]}</li>)}</ol>
      {step !== "situation" && step !== "urgent" && <UrgentPanel p={p} />}

      {step === "situation" && (
        <section className="rp-card" data-step="situation">
          <h2>지금 어떤 상황인가요?</h2>
          <div className="rp-opts">
            {RULES.situations.map((o) => (
              <label key={o.v} className="rp-opt"><input type="radio" name="rp-situation" value={o.v} checked={p.situation === o.v} onChange={() => setP((s) => ({ ...s, situation: o.v }))} /><span>{o.label}</span></label>
            ))}
          </div>
        </section>
      )}

      {step === "urgent" && (
        <section className="rp-card" data-step="urgent">
          <h2>처분서에 적힌 내용부터 확인합니다</h2>
          <p className="rp-banner warn">처분서를 받았다면 서류 준비보다 <b>처분 이름과 기한</b>을 먼저 확인하고 상담을 받으세요. 아래 값은 처분서에 적힌 그대로 옮겨 적어 주세요(모르면 비워 두세요).</p>
          {qs(DISP)}
          <UrgentPanel p={p} />
        </section>
      )}

      {step === "basic" && (
        <section className="rp-card" data-step="basic">
          <h2>통지·체류·형사절차</h2>
          {qs(BASIC)}
        </section>
      )}

      {step === "cases" && (
        <section className="rp-card" data-step="cases">
          <h2>어떤 일과 관련되어 있나요? (여러 개 선택)</h2>
          <p className="rp-help">아래 이름은 상황을 고르기 위한 분류이며 공식 죄명과 다를 수 있습니다.</p>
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
          <h3>출입국·체류 위반 (함께 선택 가능)</h3>
          <div className="rp-opts">
            {RULES.immigration_violations.map((o) => (
              <label key={o.id} className="rp-opt"><input type="checkbox" data-offense={o.id} checked={p.immig.includes(o.id)} onChange={(e) => toggle("immig", o.id, e.target.checked)} /><span>{o.label}</span></label>
            ))}
          </div>
          <h3>그 밖에</h3>
          <div className="rp-opts">
            <label className="rp-opt"><input type="checkbox" data-offense="unknown_name" checked={p.offenses.includes("unknown_name")} onChange={(e) => toggle("offenses", "unknown_name", e.target.checked)} /><span>죄명을 모르겠어요</span></label>
            <label className="rp-opt"><input type="checkbox" data-offense="other" checked={p.offenses.includes("other")} onChange={(e) => toggle("offenses", "other", e.target.checked)} /><span>기타</span></label>
          </div>
          {p.offenses.includes("other") && <div className="rp-q"><label htmlFor="rp-other">기타 — 어떤 일인지 짧게</label><input id="rp-other" type="text" value={p.otherText || ""} onChange={(e) => setP((s) => ({ ...s, otherText: e.target.value }))} /></div>}
        </section>
      )}

      {step === "caseq" && (
        <section data-step="caseq">
          <h2>사건별 추가 질문</h2>
          {needsVictimWarning(p) && <p className="rp-banner urgent" data-rp="victim-warning">{PETITION.victim_warning}</p>}
          {!nCases && <p className="rp-banner warn">사건 유형을 고르지 않았습니다. 앞 단계에서 고르거나 &apos;죄명을 모르겠어요&apos;를 선택해 주세요.</p>}
          {caseQuestionPlan(p).map(({ c, ids, shared }) => (
            <div key={c.id} className="rp-card" data-case={c.id}>
              <h3>{c.label}</h3>
              {shared.length > 0 && <p className="rp-help">앞에서 답한 질문 {shared.length}개는 다시 묻지 않습니다.</p>}
              {qs(ids)}
              {ids.length === 0 && <p className="rp-help">앞 사건에서 같은 질문에 모두 답했습니다.</p>}
            </div>
          ))}
        </section>
      )}

      {step === "facts" && (
        <section className="rp-card" data-step="facts">
          <h2>사실관계와 이미 한 조치</h2>
          <p className="rp-help">이미 한 일과 앞으로 할 일을 나눠 적어 주세요. 하지 않은 일을 한 것처럼 적으면 오히려 불리할 수 있습니다.</p>
          {qs(FACTS)}
        </section>
      )}

      {step === "stay" && (
        <section className="rp-card" data-step="stay">
          <h2>한국에 계속 있어야 하는 구체적인 사정</h2>
          <p className="rp-help">&apos;자녀가 있다&apos;에서 끝내지 말고, 누가 어떤 도움에 기대고 있는지, 출국하면 무엇이 바뀌는지 적어 주세요.</p>
          <div className="rp-opts">
            {RULES.stay_needs.map((n) => <label key={n.id} className="rp-opt"><input type="checkbox" data-need={n.id} checked={p.needs.includes(n.id)} onChange={(e) => toggle("needs", n.id, e.target.checked)} /><span>{n.label}</span></label>)}
          </div>
          {p.needs.map((nid) => {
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

      <div className="rp-btns rp-sticky">
        {idx > 0 && <button type="button" className="rp-btn sub" onClick={() => go(-1)} data-rp="prev">이전</button>}
        {step !== "result" && <button type="button" className="rp-btn" onClick={() => go(1)} disabled={step === "situation" && !p.situation} data-rp="next">{steps[idx + 1] === "result" ? "결과 보기" : "다음"}</button>}
      </div>
    </div>
  );
}

function Result({ p, setP }: { p: PrepState; setP: (f: (s: PrepState) => PrepState) => void }) {
  const secs = buildChecklist(p);
  const doc = composeChecklist(p);
  return (
    <section data-step="result">
      <h2>준비할 서류</h2>
      <p className="rp-banner info"><b>관할 출입국이 요청한 서류를 우선 확인하세요.</b> 아래 목록은 입력한 내용으로 정리한 준비 안내이며, 서류를 낸다고 결과가 정해지지는 않습니다.</p>
      <p className="rp-small">우선순위: <span className="rp-tier notice">{TIER_LABEL.notice}</span><span className="rp-tier core">{TIER_LABEL.core}</span><span className="rp-tier support">{TIER_LABEL.support}</span></p>
      {secs.map((s) => s.rows.length > 0 && (
        <div key={s.id} className="rp-sec" data-sec={s.id}>
          <h3>{s.title}</h3>
          {s.rows.map((r) => (
            <div key={r.key} className="rp-row" data-doc={r.doc} data-tier={r.tier}>
              <div className="nm"><span className={`rp-tier ${r.tier}`}>{TIER_LABEL[r.tier]}</span>{r.name}</div>
              <dl>
                <dt>입증할 사실</dt><dd>{r.proves}</dd>
                <dt>발급·확보 방법</dt><dd>{r.how}</dd>
                {r.alt && (<><dt>대체자료</dt><dd>{r.alt}</dd></>)}
                {r.use && (<><dt>활용</dt><dd>{r.use}</dd></>)}
                <dt>상태</dt><dd data-rp="status">{r.status}</dd>
              </dl>
              <StatusSelect label="상태 바꾸기" value={r.statusV} onChange={(v) => setP((st) => ({ ...st, docStatus: { ...st.docStatus, [r.key]: v } }))} />
            </div>
          ))}
        </div>
      ))}
      <h2>목록 내려받기</h2>
      <Downloads doc={doc} />
      <h2>다음 단계</h2>
      <div className="rp-tools">
        <a className="rp-tool" href="/ko/review-prep/statement" data-rp="to-statement"><b>반성문 쓰기</b>지금 입력한 사실을 가져와 확인·수정합니다</a>
        <a className="rp-tool" href="/ko/review-prep/statement#import" data-rp="to-statement-import"><b>판결문으로 이어 쓰기(선택)</b>판결문·결정서가 있으면 반성문 화면에서 불러와 칸 채우기를 도울 수 있습니다. 없어도 됩니다 — 파일은 서버로 보내지 않습니다</a>
        <a className="rp-tool" href="/ko/review-prep/petition" data-rp="to-petition"><b>탄원서 요청</b>부모·배우자·동료·고용주·친구에게 링크 보내기</a>
      </div>
    </section>
  );
}
