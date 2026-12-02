"use client";
import "./rp.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { PETITION, writerFields, writerVisible, type PetQ } from "../../lib/review-prep/rules";
import { setPolishAuth } from "../../lib/review-prep/ai-hook";
import { composePetition, type PetDraft, type Fact } from "../../lib/review-prep/compose";
import { rp, ROLE_LABEL } from "../../lib/review-prep/api";
import { loadPetLocal, savePetLocal, petDraftKey, clearPet, petSavedAt, pauseSaving, purgeExpired, KEEP_DAYS } from "../../lib/review-prep/store";
import { useResume } from "./Resume";
import { isForeign } from "../../lib/review-prep/doc-model";
import { DocView } from "./ui";
import { useAiPolish, type AiState } from "./AiPolish";
import { t, getLang, LANGS, LANG_NAME, type Lang } from "../../lib/review-prep/i18n";
import { useDocTranslation, DualDoc, type TrState } from "./DualDoc";
import type { Block, Doc } from "../../lib/review-prep/doc-model";
import { ExampleBox } from "./Example";
import { petEx } from "../../lib/review-prep/examples";

type Info = { role: string; wrole?: string | null; hide?: string[]; sharedName: string; summary: string; status: string; exp: number; draft: PetDraft | null; shared: unknown };
const emptyDraft = (): PetDraft => ({ writerName: "", writerPhone: "", office: "", writtenDate: "", answers: {} });

export default function WriteApp() {
  const [token, setToken] = useState("");
  const [info, setInfo] = useState<Info | null>(null);
  const [err, setErr] = useState("");
  const [d, setD] = useState<PetDraft>(emptyDraft());
  const [confirmOk, setConfirmOk] = useState(false);
  const [msg, setMsg] = useState("");
  const [status, setStatus] = useState("");
  const [ai, setAiState] = useState<AiState | null>(null);
  const [trSt, setTrSt] = useState<TrState | null>(null);
  const loaded = useRef(false);
  const iid = useMemo(() => { try { return JSON.parse(atob((token.split(".")[0] || "").replace(/-/g, "+").replace(/_/g, "/"))).i as string; } catch { return ""; } }, [token]);
  // LAW-STORE-1201: 탄원인 자기 답변도 같은 원칙(이어서/새로 시작, 7일 자동 삭제, 내려받은 뒤 지우기)
  const resume = useResume(iid ? `pet:${iid}` : null, () => petSavedAt(iid), () => clearPet(iid), t("서버에 임시 저장한 답변이 있으면 그 내용은 그대로 남습니다(지우려면 아래 [내 답변 지금 삭제]).") );

  useEffect(() => {
    const tk = new URLSearchParams(location.hash.slice(1)).get("t") || "";
    setToken(tk);
    // LAW-PAY-1201: 탄원인의 AI 작성은 신청인이 결제한 링크로만(탄원인은 결제와 무관 — 화면에 결제 정보 없음)
    setPolishAuth(tk ? { "x-rp-token": tk } : {});
    if (!tk) { setErr(t("링크가 올바르지 않습니다. 받은 링크 전체를 그대로 열어 주세요.")); return; }
    rp<Info>("p_get", {}, { token: tk })
      .then((r) => {
        setInfo(r); setStatus(r.status);
        let id = ""; try { id = JSON.parse(atob(tk.split(".")[0].replace(/-/g, "+").replace(/_/g, "/"))).i; } catch { /* */ }
        purgeExpired();
        const local = id ? loadPetLocal<PetDraft>(id) : null;
        const dr = local || r.draft || emptyDraft();
        setD({ ...dr, role: dr.role || r.wrole || r.role });
        if (id) { setAiState(loadPetLocal<AiState>(`${id}.ai`)); setTrSt(loadPetLocal<TrState>(`${id}.tr`)); }
        loaded.current = true;
      })
      .catch((e) => setErr((e as { code?: string }).code === "invalid_link" ? t("이 링크는 만료되었거나 폐기되었습니다. 요청한 분에게 새 링크를 받아 주세요.") : t("지금은 열 수 없습니다. 잠시 뒤 다시 시도해 주세요.")));
  }, []);
  useEffect(() => {
    if (!loaded.current || !iid) return;
    // 빈 초안은 기기에 남기지 않는다(답변 삭제 뒤 빈 값이 다시 저장되지 않게)
    const empty = !d.writerName && !d.writerPhone && !d.office && !d.writtenDate && !Object.keys(d.answers).length;
    if (empty) { try { localStorage.removeItem(petDraftKey(iid)); } catch { /* */ } }
    else savePetLocal(iid, d);
  }, [d, iid]);
  const setAi = (a: AiState | null) => { setAiState(a); if (iid) savePetLocal(`${iid}.ai`, a); };
  // AI 문장(LAW-AI-1201) — AI 결과는 이 기기에만 저장(서버 임시 저장 p_save 에는 넣지 않음)
  const role = d.role || info?.role || "";
  const baseDoc = useMemo(() => (info ? composePetition(info.role, info.sharedName, d, confirmOk) : null), [info, d, confirmOk]);
  const aiOpts = useMemo(() => ({ kind: "petition" as const, mode: "normal" as const, role: role ? ROLE_LABEL[role] : "", context: role ? [`탄원인 유형: ${ROLE_LABEL[role]}`] : [], names: { applicant: info?.sharedName, writer: d.writerName } }), [info, role, d.writerName]); // i18n-ignore — AI 프롬프트 맥락(한국어)
  const aiP = useAiPolish(baseDoc, aiOpts, ai, setAi);
  // LAW-I18N-1201(보스 8758 4): 탄원인도 자기 언어로 — 한국어 제출본 + 탄원인 언어 확인본. 문단별로 고치면 짝 문단 다시 번역.
  const L = getLang();
  const withEdits = (x: Doc | null): Doc | null => (!x || !d.edits || !Object.keys(d.edits).length ? x : { ...x, blocks: x.blocks.map((b, i): Block => (b.t === "p" && d.edits![`${i}:${b.text}`] !== undefined ? { ...b, text: d.edits![`${i}:${b.text}`], check: undefined } : b)) });
  const docE = useMemo(() => withEdits(aiP.shown || baseDoc), [aiP.shown, baseDoc, d.edits]); // eslint-disable-line react-hooks/exhaustive-deps
  const trNames = useMemo(() => ({ applicant: info?.sharedName, writer: d.writerName }), [info?.sharedName, d.writerName]);
  const trOpts = useMemo(() => ({ kind: "petition" as const, lang: L, names: trNames, ready: aiP.settled, waitNote: t("AI가 한국어 제출본을 다 쓰면 확인용 번역을 바로 만듭니다.") }), [L, trNames, aiP.settled]);
  const setTr = (x: TrState) => { setTrSt(x); if (iid) savePetLocal(`${iid}.tr`, x); };
  const tr = useDocTranslation(docE, trOpts, trSt, setTr);

  if (err) return <div className="rp"><h1>{t("탄원서 작성")}</h1><p className="rp-banner warn" data-rp="link-error">{err}</p></div>;
  if (!info) return <div className="rp"><p>{t("불러오는 중…")}</p></div>;
  if (resume.gate) return <div className="rp" id="rp-top"><h1>{t("탄원서 작성 — {role}", { role: t(ROLE_LABEL[role] || "") })}</h1>{resume.note}{resume.gate}</div>;
  const R = PETITION.roles.find((r) => r.id === role);
  const roleChoices = PETITION.roles.filter((r) => !(info.hide || []).includes(r.id));
  const wf = writerFields(role).filter((q) => writerVisible(q, d.answers));
  const qs: PetQ[] = [...PETITION.common.slice(0, 2), ...(R?.questions || []), ...PETITION.common.slice(2)];
  const setA = (id: string, v: unknown) => setD((x) => ({ ...x, answers: { ...x.answers, [id]: v } }));
  const doc = docE || composePetition(info.role, info.sharedName, d, confirmOk);
  const trDoc = L !== "ko" ? tr.buildFor(doc) : null;
  const trDone = !!trDoc && tr.pending === 0 && !tr.busy;

  async function save(share: boolean) {
    setMsg("");
    if (share && (!d.writerName.trim() || !String(d.answers.w_birth || "").trim() || !confirmOk)) { setMsg(t("이름과 생년월일을 적고 확인란에 표시해 주세요.")); return; }
    try {
      const r = await rp<{ status: string; editingAfterShare: boolean }>(share ? "p_share" : "p_save", share ? { draft: d, letter: { ...doc, draft: false, blocks: doc.blocks.map((b) => (b.t === "p" ? (b.filled ? { t: "p", text: b.text, filled: true } : { t: "p", text: b.text }) : b)) /* LAW-FILL-1201 */, ...(trDone && trDoc ? { tr: { ...trDoc, draft: false, blocks: trDoc.blocks.map((b) => (b.t === "p" ? { t: "p", text: b.text } : b)) } } : {}) }, confirm: true } : { draft: d }, { token });
      setStatus(r.status);
      setMsg(share ? t("신청인에게 보냈습니다. 내용을 바꾸면 다시 확인·공유해야 신청인에게 반영됩니다.") : r.editingAfterShare ? t("임시 저장했습니다. 신청인에게는 다시 확인·공유하기 전까지 이전 문안이 보입니다.") : t("임시 저장했습니다."));
    } catch { setMsg(t("저장하지 못했습니다. 작성 내용은 이 기기에 남아 있으니 잠시 뒤 다시 눌러 주세요.")); }
  }

  // LAW-UPLOAD-1201: 내 답변을 서버(임시 저장·공유본)와 이 기기에서 바로 지운다
  async function removeMine() {
    if (!confirm(t("내 답변을 지금 삭제할까요? 서버에 임시 저장·공유된 내 탄원서와 이 기기에 남은 작성 내용이 바로 지워집니다."))) return;
    try { await rp("p_delete", {}, { token }); }
    catch { setMsg(t("서버에서 지우지 못했습니다. 잠시 뒤 다시 눌러 주세요.")); return; }
    clearPet(iid);
    setD({ ...emptyDraft(), role }); setAiState(null); setConfirmOk(false); setStatus("withdrawn");
    setMsg(t("내 답변을 삭제했습니다. 서버와 이 기기에 내 작성 내용이 남아 있지 않습니다."));
  }

  return (
    <div className="rp" id="rp-top">
      <h1>{t("탄원서 작성 — {role}", { role: t(ROLE_LABEL[role] || "") })}</h1>
      <div className="rp-q rp-langpick" data-rp="write-lang">
        <label htmlFor="rp-wlang">{t("작성 언어")} / Language</label>
        <select id="rp-wlang" value={L} onChange={(e) => { location.href = `/${e.target.value}/review-prep/write${location.search}${location.hash}`; }}>
          {LANGS.map((l: Lang) => <option key={l} value={l}>{LANG_NAME[l]}</option>)}
        </select>
        <p className="rp-help">{L === "ko" ? t("다른 언어로 쓰려면 언어를 고르세요. 한국어 제출본과 그 언어 확인용 번역본이 함께 만들어집니다.") : t("{lang}로 적으면 AI가 한국어 제출본을 쓰고, 같은 내용을 {lang} 확인용 번역본으로 보여 줍니다(번역본은 제출용이 아닙니다).", { lang: LANG_NAME[L] })}</p>
      </div>
      <p className="rp-banner info" data-rp="request-info" style={{ whiteSpace: "pre-line" }}><b>{info.sharedName}</b> {t("님이 탄원서를 부탁했습니다.")}<br />{info.summary}</p>
      {resume.note}
      <p className="rp-small" data-rp="store-note">{t("작성 중인 답변은 이 기기(브라우저)에도 저장되며 마지막 수정 후 {n}일이 지나면 이 기기에서 자동으로 지워집니다.", { n: KEEP_DAYS })}</p>
      <p className="rp-banner warn">{t("직접 보거나 기록으로 확인한 사실과 전해 들은 사실을 나눠 적어 주세요. 이 화면에서는 신청인의 반성문이나 다른 사람의 답변을 볼 수 없습니다. 서명은 출력 뒤 직접 합니다.")}</p>

      <section className="rp-card" data-rp="writer-info">
        <h2>{t("작성자 정보")}</h2>
        <fieldset className="rp-q" style={{ border: 0, padding: 0 }} data-rp="writer-role">
          <legend style={{ fontWeight: 600, marginBottom: 6 }}>{t("나는 신청인의")}</legend>
          <div className="rp-opts">{roleChoices.map((r) => <label key={r.id} className="rp-opt"><input type="radio" name="rp-wrole" data-wrole={r.id} checked={role === r.id} onChange={() => setD({ ...d, role: r.id })} /><span>{r.label}</span></label>)}</div>
          <p className="rp-help">{t("요청받은 유형이 맞지 않으면 바꿀 수 있습니다. 바꾸면 아래 질문도 바뀝니다.")}</p>
        </fieldset>
        <div className="rp-q"><label htmlFor="rp-wn">{t("성명")}</label><input id="rp-wn" type="text" autoComplete="name" value={d.writerName} onChange={(e) => setD({ ...d, writerName: e.target.value })} /></div>
        {wf.map((q) => <PQ key={q.id} q={q} value={d.answers[q.id]} onChange={(v) => setA(q.id, v)} />)}
        <div className="rp-q"><label htmlFor="rp-wp">{t("연락처(선택)")}</label><input id="rp-wp" type="tel" value={d.writerPhone} onChange={(e) => setD({ ...d, writerPhone: e.target.value })} /></div>
        <p className="rp-small">{t("이름·생년월일·연락처는 AI 문장 작성에 보내지 않습니다. 신분증 번호는 적지 않습니다.")}</p>
      </section>

      <section className="rp-card" data-rp="questions">
        <h2>{t("질문")}</h2>
        {qs.map((q) => <PQ key={q.id} q={q} role={role} value={d.answers[q.id]} onChange={(v) => setA(q.id, v)} />)}
        <div className="rp-q"><label htmlFor="rp-wd">{t("작성일(비우면 오늘 날짜)")}</label><input id="rp-wd" type="text" value={d.writtenDate} onChange={(e) => setD({ ...d, writtenDate: e.target.value })} /></div>
      </section>

      <section data-rp="preview" ref={(el) => { aiP.previewRef(el); tr.viewRef(el); }}>
        <h2>{t("미리보기")}</h2>
        {aiP.top}
        {L !== "ko" ? (
          <DualDoc ko={doc} tr={tr} trDoc={trDoc} onEditKo={(i, text) => { const b = (aiP.shown || baseDoc)?.blocks[i]; if (b && b.t === "p") setD((x) => ({ ...x, edits: { ...(x.edits || {}), [`${i}:${b.text}`]: text } })); }} />
        ) : <DocView doc={doc} />}
        {L !== "ko" && d.edits && Object.keys(d.edits).length > 0 && <div className="rp-btns"><button type="button" className="rp-btn warn" onClick={() => setD((x) => ({ ...x, edits: {} }))}>{t("고친 문장 되돌리기")}</button></div>}
        {L !== "ko" && !trDone && <p className="rp-small" data-rp="share-tr-note">{t("확인용 번역이 끝난 뒤 보내면 신청인도 번역본을 함께 받습니다.")}</p>}
        <div className="rp-btns"><button type="button" className="rp-btn sub" onClick={() => save(false)} data-rp="save">{t("임시 저장")}</button></div>
        <label className="rp-opt" style={{ margin: "10px 0" }}><input type="checkbox" data-rp="confirm" checked={confirmOk} onChange={(e) => setConfirmOk(e.target.checked)} /><span>{t("직접 읽고 사실과 같음을 확인했습니다. 이 문안을 신청인에게 보냅니다.")}</span></label>
        <div className="rp-btns"><button type="button" className="rp-btn" onClick={() => save(true)} data-rp="share">{t("신청인에게 보내기")}</button></div>
        {msg && <p className="rp-banner ok" role="status" data-rp="msg">{msg}</p>}
        {status === "shared" && <p className="rp-small" data-rp="shared-state">{t("신청인에게 보냄 — 출력·서명은 신청인이 문서를 받아 안내합니다.")}</p>}
        {status === "shared" && <p className="rp-small" data-rp="after-share">{t("보낸 뒤 이 기기에 남은 작성 내용이 필요 없으면 지워도 됩니다.")} <button type="button" className="rp-btn sub" style={{ minHeight: 40, padding: "4px 12px" }} data-rp="clear-local" onClick={() => { clearPet(iid); pauseSaving(); setMsg(t("이 기기에 남은 내 작성 내용을 지웠습니다(신청인에게 보낸 문안은 그대로).")); }}>{t("이 기기에서 지우기")}</button></p>}
        <section className="rp-card" data-rp="delete-mine">
          <h2 style={{ marginTop: 0 }}>{t("내 답변 지우기")}</h2>
          <p className="rp-help">{t("서버에 임시 저장·공유한 내 탄원서는 14일 뒤 자동으로 지워집니다. 지금 바로 지울 수도 있습니다(신청인에게 공유한 문안도 함께 지워집니다).")}</p>
          <button type="button" className="rp-btn warn" onClick={removeMine} data-rp="p-delete">{t("내 답변 지금 삭제")}</button>
        </section>
      </section>
    </div>
  );
}

function PQ({ q, value, onChange, role = "" }: { q: PetQ; value: unknown; onChange: (v: unknown) => void; role?: string }) {
  // LAW-PAY-1202(보스 9078): 탄원인 유형별 작성 예시 — [예시 넣기]
  const ex = petEx(q.id, role);
  const id = `rp-pq-${q.id}`;
  if (q.type === "single")
    return (
      <fieldset className="rp-q" style={{ border: 0, padding: 0 }} data-pq={q.id}>
        <legend style={{ fontWeight: 600, marginBottom: 6 }}>{q.label}</legend>
        <div className="rp-opts">{(q.options || []).map((o) => <label key={o.v} className="rp-opt"><input type="radio" name={id} checked={value === o.v} onChange={() => onChange(o.v)} /><span>{o.label}</span></label>)}</div>
      </fieldset>
    );
  if (q.type === "multi") {
    const list = Array.isArray(value) ? (value as string[]) : [];
    return (
      <fieldset className="rp-q" style={{ border: 0, padding: 0 }} data-pq={q.id}>
        <legend style={{ fontWeight: 600, marginBottom: 6 }}>{q.label}</legend>
        <div className="rp-opts">{(q.options || []).map((o) => <label key={o.v} className="rp-opt"><input type="checkbox" checked={list.includes(o.v)} onChange={(e) => onChange(e.target.checked ? [...list, o.v] : list.filter((x) => x !== o.v))} /><span>{o.label}</span></label>)}</div>
      </fieldset>
    );
  }
  if (q.type === "facts") {
    const list: Fact[] = Array.isArray(value) ? (value as Fact[]) : [];
    const set = (i: number, f: Partial<Fact>) => onChange(list.map((x, j) => (j === i ? { ...x, ...f } : x)));
    return (
      <div className="rp-q" data-pq={q.id}>
        <span className="rp-ql" style={{ fontWeight: 600 }}>{q.label}</span>
        <p className="rp-help">{t("사실 하나씩 적고, 어떻게 알게 되었는지 골라 주세요.")}</p>
        {list.map((f, i) => (
          <div key={i} className="rp-fact">
            <input type="text" aria-label={`${q.label} ${i + 1}`} placeholder={q.ph} value={f.text} onChange={(e) => set(i, { text: e.target.value })} />
            <select aria-label={t("어떻게 알았나요")} value={f.source} onChange={(e) => set(i, { source: e.target.value as Fact["source"] })}>{PETITION.source_options.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}</select>
            <button type="button" className="rp-btn sub" onClick={() => onChange(list.filter((_, j) => j !== i))}>{t("빼기")}</button>
          </div>
        ))}
        <button type="button" className="rp-btn sub" onClick={() => onChange([...list, { text: "", source: "seen" }])} data-rp="add-fact">{t("사실 추가")}</button>
        <ExampleBox id={q.id} list={ex} value={list} onInsert={(tx, e) => onChange([...list.filter((f) => f.text.trim()), { text: tx, source: e.src || "seen" }])} />
      </div>
    );
  }
  const v = String(value ?? "");
  return (
    <div className="rp-q" data-pq={q.id}>
      <label htmlFor={id}>{q.label}{q.required ? t(" (필수)") : ""}</label>
      {q.help && <p className="rp-help">{q.help}</p>}
      {q.type === "longtext" ? <textarea id={id} rows={2} style={{ minHeight: 64 }} placeholder={q.ph} value={v} onChange={(e) => onChange(e.target.value)} /> : <input id={id} type={q.type === "date" ? "date" : "text"} placeholder={q.type === "date" ? undefined : q.ph} required={q.required} value={v} onChange={(e) => onChange(e.target.value)} />}
      <ExampleBox id={q.id} list={ex} value={v} onInsert={(tx) => onChange(tx)} />
      {v && isForeign(v) && <p className="rp-help">{t("한국어가 아닌 글은 기본 서식에 〔번역 필요〕로 표시됩니다. 미리보기의 ‘AI 작성본’은 한국어로 옮겨 씁니다.")}</p>}
    </div>
  );
}
