"use client";
import "./rp.css";
import { useEffect, useMemo, useState } from "react";
import { emptyPrep, selectedCases, optLabel, type PrepState } from "../../lib/review-prep/rules";
import { loadPrep, loadStmt, saveStmt } from "../../lib/review-prep/store";
import { composeStatement, statementFromPrep, needsFactMode, autoMeasures, type StatementInput } from "../../lib/review-prep/compose";
import { polish } from "../../lib/review-prep/ai-hook";
import type { Doc, Block } from "../../lib/review-prep/doc-model";
import { isForeign } from "../../lib/review-prep/doc-model";
import { UrgentPanel, DocView, Downloads } from "./ui";

type Saved = { input: StatementInput; edits: Record<string, string>; lang: string; ack: boolean };
const Q6: [keyof StatementInput, string, string][] = [
  ["s1", "1) 내가 인정하거나 직접 확인한 사실", "언제·어디서·무엇을 — 직접 확인한 것만 적어 주세요."],
  ["s2", "2) 이 일로 생긴 피해나 위험을 어떻게 생각하나요", "다른 사람이나 가족에게 어떤 피해·걱정이 생겼는지"],
  ["s3", "3) 피해를 회복하거나 바로잡기 위해 언제 무엇을 했나요", "이미 한 일만 적어 주세요."],
  ["s4", "4) 다시 일어나지 않도록 실제로 바꾼 것", "이미 한 일만 적어 주세요."],
  ["s5", "5) 앞으로 할 조치와 기한", ""],
  ["s6", "6) 한국에서 가족 돌봄·치료·직장·학업 등 구체적인 사정", ""],
];

export default function StatementApp() {
  const [p, setP] = useState<PrepState>(emptyPrep());
  const [st, setSt] = useState<Saved | null>(null);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");
  const [doc, setDoc] = useState<Doc | null>(null);

  useEffect(() => {
    const prep = loadPrep();
    setP(prep);
    const saved = loadStmt<Saved>();
    const base = statementFromPrep(prep);
    if (saved) {
      // 필요서류 폼에서 새로 적은 내용은 빈 칸에만 채운다(직접 고친 칸은 덮어쓰지 않음)
      const merged = { ...base, ...saved.input } as StatementInput;
      for (const k of ["s1", "s3", "s4", "s5", "s6", "stayStatus"] as const) if (!merged[k] && base[k]) merged[k] = base[k];
      if (!needsFactMode(prep) && merged.mode !== "normal") merged.mode = "normal";
      if (needsFactMode(prep) && merged.mode === "normal") merged.mode = "facts_only";
      setSt({ ...saved, input: merged });
    } else setSt({ input: base, edits: {}, lang: "ko", ack: false });
  }, []);
  useEffect(() => { if (st) saveStmt(st); }, [st]);

  const baseDoc = useMemo(() => (st ? composeStatement(p, st.input) : null), [p, st]);
  // 직접 고친 문단을 반영(원래 문장이 바뀌면 그 수정은 버린다)
  const edited = useMemo(() => {
    if (!baseDoc || !st) return null;
    const blocks: Block[] = baseDoc.blocks.map((b, i) => (b.t === "p" && st.edits[`${i}:${b.text}`] !== undefined ? { ...b, text: st.edits[`${i}:${b.text}`] } : b));
    return { ...baseDoc, blocks };
  }, [baseDoc, st]);

  // 문장 정리 훅(1차는 꺼짐). 실패해도 입력 내용으로 기본 서식을 유지한다(완료 기준 8).
  useEffect(() => {
    if (!edited || !st) return;
    let alive = true;
    const simulateFail = new URLSearchParams(location.search).get("polish") === "fail";
    polish(edited, { lang: st.lang, simulateFail })
      .then((r) => { if (alive) { setDoc(r || edited); setNotice(""); } })
      .catch(() => { if (alive) { setDoc(edited); setNotice("문장 정리를 하지 못해 입력한 내용으로 기본 서식을 채웠습니다. 작성한 내용은 그대로 남아 있습니다."); } });
    return () => { alive = false; };
  }, [edited, st]);

  if (!st) return <div className="rp"><p>불러오는 중…</p></div>;
  const I = st.input;
  const set = (k: keyof StatementInput, v: unknown) => setSt((s) => (s ? { ...s, input: { ...s.input, [k]: v } } : s));
  const disp = p.situation === "disposition";
  const factMode = needsFactMode(p);
  const cases = selectedCases(p);
  const hasPrep = cases.length > 0 || !!p.answers.facts_admitted;
  const m = autoMeasures(p);
  const foreign = Q6.filter(([k]) => String(I[k] || "").split(/\n+/).some((l) => isForeign(l)));
  const gated = disp && !st.ack;

  return (
    <div className="rp" id="rp-top">
      <nav className="rp-crumb"><a href="/ko">홈</a> &gt; <a href="/ko/review-prep">사범심사 준비 도구</a> &gt; 반성문</nav>
      <h1>본인 반성문 쓰기</h1>
      <p className="rp-lead">필요서류 확인에서 입력한 사실을 가져와 확인·수정한 뒤 한국어 반성문을 만듭니다. 입력하지 않은 사실은 문서에 들어가지 않습니다.</p>
      <p className="rp-banner info">관할 출입국이 요청한 서류를 우선 확인하세요. 반성문은 사정을 설명하는 서류이며 결과를 정하지 않습니다.</p>

      {disp && (
        <>
          <UrgentPanel p={p} />
          <label className="rp-opt" style={{ margin: "10px 0" }}><input type="checkbox" data-rp="ack" checked={st.ack} onChange={(e) => setSt((s) => (s ? { ...s, ack: e.target.checked } : s))} /><span>처분서 원본으로 처분 이름·기한을 확인했고, 상담 안내를 보았습니다.</span></label>
        </>
      )}

      {gated ? (
        <p className="rp-banner warn" data-rp="gated">처분서 기한 확인을 먼저 해 주세요. 확인하면 반성문 작성 화면이 열립니다.</p>
      ) : (
        <>
          <section className="rp-card" data-rp="imported">
            <h2>가져온 내용 확인</h2>
            {!hasPrep && <p className="rp-banner warn">필요서류 확인에서 입력한 내용이 없습니다. <a href="/ko/review-prep">필요서류 확인</a>을 먼저 하면 칸이 자동으로 채워집니다.</p>}
            <ul style={{ paddingLeft: 20, margin: 0 }}>
              {cases.length > 0 && <li>사건 유형: {cases.map((c) => c.label).join(", ")}</li>}
              {!!p.answers.stage && <li>형사절차: {optLabel("stage", p.answers.stage)}</li>}
              {!!p.answers.dispute && <li>사실관계: {optLabel("dispute", p.answers.dispute)}</li>}
              {[...m.recovery.done, ...m.prevention.done].map((t, i) => <li key={i}>확인된 조치: {t}</li>)}
              {[...m.prevention.planned, ...m.recovery.planned].map((t, i) => <li key={"p" + i}>예정: {t}</li>)}
            </ul>
            <p className="rp-small">조치 문장은 필요서류 확인에서 고른 상태(완료·진행 중·예정)대로만 들어갑니다. 바꾸려면 <a href="/ko/review-prep?step=caseq">사건별 질문</a>에서 고쳐 주세요.</p>
          </section>

          {factMode && (
            <section className="rp-card" data-rp="mode">
              <h2>수사·재판 중이거나 다투는 사실이 있습니다</h2>
              <p className="rp-help">이 경우 혐의를 인정하는 문장은 자동으로 넣지 않습니다. 작성 방식을 골라 주세요.</p>
              <div className="rp-opts">
                <label className="rp-opt"><input type="radio" name="rp-mode" data-mode="facts_only" checked={I.mode === "facts_only"} onChange={() => set("mode", "facts_only")} /><span>본인이 확인한 사실만 작성</span></label>
                <label className="rp-opt"><input type="radio" name="rp-mode" data-mode="review_later" checked={I.mode === "review_later"} onChange={() => set("mode", "review_later")} /><span>사실관계 정리 후 검토(초안만)</span></label>
              </div>
            </section>
          )}

          <section className="rp-card">
            <h2>제출처와 본인 정보</h2>
            {([["office", "제출처(예: ○○출입국·외국인사무소장)", "비우면 '관할 출입국·외국인관서장'으로 적힙니다."], ["name", "이름", ""], ["nationality", "국적", ""], ["birth", "생년월일", ""], ["stayStatus", "체류자격", ""], ["phone", "연락처(선택)", ""]] as const).map(([k, l, h]) => (
              <div key={k} className="rp-q"><label htmlFor={`rp-s-${k}`}>{l}</label>{h && <p className="rp-help">{h}</p>}<input id={`rp-s-${k}`} type="text" value={String(I[k] || "")} onChange={(e) => set(k, e.target.value)} /></div>
            ))}
            <p className="rp-help">외국인등록번호는 이 화면에 넣지 않고, 출력한 뒤 직접 적어 주세요.</p>
          </section>

          <section className="rp-card">
            <h2>반성문 질문</h2>
            <div className="rp-q">
              <label htmlFor="rp-lang">입력한 언어</label>
              <select id="rp-lang" value={st.lang} onChange={(e) => setSt((s) => (s ? { ...s, lang: e.target.value } : s))}>
                <option value="ko">한국어</option>
                <option value="other">그 밖의 언어(한국어 문장은 직접 옮겨야 함)</option>
              </select>
              <p className="rp-help">제출 문서는 한국어로 만들어집니다. 한국어가 아닌 문장은 〔번역 필요〕로 표시됩니다.</p>
            </div>
            {p.answers.stage === "final" && I.mode !== "review_later" && (
              <div className="rp-q"><label htmlFor="rp-s-jFacts">판결·처분서에 적힌 사실(요약)</label><p className="rp-help">판결에서 인정된 사실과 내가 확인한 사실이 다르면 둘을 나눠 적습니다.</p><textarea id="rp-s-jFacts" value={I.jFacts} onChange={(e) => set("jFacts", e.target.value)} /></div>
            )}
            {Q6.map(([k, l, h]) => (I.mode === "review_later" && (k === "s1" || k === "s2") ? null : (
              <div key={k} className="rp-q"><label htmlFor={`rp-s-${k}`}>{l}</label>{h && <p className="rp-help">{h}</p>}<textarea id={`rp-s-${k}`} value={String(I[k] || "")} onChange={(e) => set(k, e.target.value)} /></div>
            )))}
            <div className="rp-q"><label htmlFor="rp-s-writtenDate">작성일(비우면 오늘 날짜)</label><input id="rp-s-writtenDate" type="text" placeholder="예: 2026년 12월 1일" value={I.writtenDate} onChange={(e) => set("writtenDate", e.target.value)} /></div>
          </section>

          {foreign.length > 0 && <p className="rp-banner warn" data-rp="foreign">한국어가 아닌 문장이 있습니다({foreign.map(([, l]) => l.slice(0, 2)).join(" ")}). 1차 화면은 자동 번역을 하지 않으므로 문서에 〔번역 필요〕로 표시됩니다. 제출 전 한국어로 옮겨 주세요.</p>}
          {notice && <p className="rp-banner warn" data-rp="polish-fail" role="status">{notice}</p>}

          <section data-rp="preview">
            <h2>미리보기 {doc?.draft ? "(초안)" : "(최종본)"}</h2>
            <div className="rp-btns" style={{ marginTop: 0 }}>
              <button type="button" className="rp-btn sub" onClick={() => setEditing((x) => !x)} data-rp="edit-toggle">{editing ? "고치기 끝" : "문장 직접 고치기"}</button>
              {Object.keys(st.edits).length > 0 && <button type="button" className="rp-btn warn" onClick={() => setSt((s) => (s ? { ...s, edits: {} } : s))}>고친 문장 되돌리기</button>}
            </div>
            {editing && baseDoc ? (
              <div className="rp-card rp-edit">
                {baseDoc.blocks.map((b, i) => (b.t === "p" ? (
                  <div key={i} className="rp-q"><textarea aria-label={`문단 ${i}`} style={{ minHeight: 70 }} value={st.edits[`${i}:${b.text}`] ?? b.text} onChange={(e) => setSt((s) => (s ? { ...s, edits: { ...s.edits, [`${i}:${b.text}`]: e.target.value } } : s))} /></div>
                ) : b.t === "h" ? <h3 key={i}>{b.text}</h3> : null))}
              </div>
            ) : doc && <DocView doc={doc} />}
            <label className="rp-opt" style={{ margin: "14px 0" }}>
              <input type="checkbox" data-rp="final" disabled={I.mode === "review_later"} checked={I.final && I.mode !== "review_later"} onChange={(e) => set("final", e.target.checked)} />
              <span>내용을 직접 읽고 사실과 같음을 확인했습니다(최종본으로 내려받기){I.mode === "review_later" ? " — '사실관계 정리 후 검토'는 초안만 가능합니다" : ""}</span>
            </label>
            {doc && <Downloads doc={doc} note="서명은 출력한 뒤 본인이 직접 합니다. 이 도구는 출입국에 자동으로 제출하지 않습니다." />}
          </section>
          <p><a className="rp-btn sub" href="/ko/review-prep/petition">다음: 탄원서 요청</a></p>
        </>
      )}
    </div>
  );
}
