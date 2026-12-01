"use client";
import "./rp.css";
import { useCallback, useEffect, useState } from "react";
import { PETITION, emptyPrep, needsVictimWarning, hiddenRoles, petitionLinks, isPending, noticeButPending, type PrepState } from "../../lib/review-prep/rules";
import { PENDING_NOTE, NOTICE_PENDING_NOTE, WM_PENDING } from "../../lib/review-prep/compose";
import { payApi, payHeader } from "../../lib/review-prep/pay";
import { usePay, PayPanel, REFUND_CONFIRM } from "./PayPanel";
import { loadPrep, savePrep, loadOwner, saveOwner, loadStmt, clearApp, appSavedAt, pauseSaving, KEEP_DAYS, sessionChosen, markChosen, type OwnerRef } from "../../lib/review-prep/store";
import { DocIntake } from "./DocIntake";
import Intro from "./Intro";
import { applyIntakeToPrep, intakeOf } from "../../lib/review-prep/intake";
import { useResume } from "./Resume";
import type { JMeta } from "../../lib/review-prep/compose";
import { maskSensitive, maskTail } from "../../lib/review-prep/upload/mask";
import { rp, ROLE_LABEL, STATUS_KO } from "../../lib/review-prep/api";
import type { Block, Doc } from "../../lib/review-prep/doc-model";
import { UrgentPanel, DocView, Downloads } from "./ui";

type Inv = { id: string; role: string; label: string; status: string; exp: number; sharedAt: string | null; editingAfterShare: boolean; orderId?: string | null };
type Owner = OwnerRef & { tokens?: Record<string, string> };

export default function PetitionApp() {
  const [p, setP] = useState<PrepState>(emptyPrep());
  const [avail, setAvail] = useState<boolean | null>(null);
  const [own, setOwn] = useState<Owner | null>(null);
  const [name, setName] = useState("");
  const [summary, setSummary] = useState("출입국 사범심사를 준비하고 있어 탄원서를 부탁드립니다.");
  const [role, setRole] = useState("parent");
  const [label, setLabel] = useState("");
  const [list, setList] = useState<Inv[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<Record<string, Doc | null>>({});
  const [copied, setCopied] = useState("");
  // LAW-UPLOAD-1201
  const [jm, setJm] = useState<JMeta | null>(null); // 반성문 화면에서 확인한 판결 정보(이 기기 저장분)
  const [addJ, setAddJ] = useState(false); // 탄원인에게 보여 줄 요약에 판결 요지 한 줄 넣기 — 기본 끔
  const [idv, setIdv] = useState<{ nationality?: string; birth?: string; arcNo?: string; passportNo?: string }>({}); // 메모리 전용
  const [maskPreview, setMaskPreview] = useState(true);
  const [maskDoc, setMaskDoc] = useState(false);
  const [dlDone, setDlDone] = useState<Record<string, boolean>>({});
  const [done, setDone] = useState("");
  // LAW-DOCS-1201: 필요서류 답과 연결된 '확인 부탁' 한 줄(기본 넣음, 끌 수 있음)
  const [useAsk, setUseAsk] = useState(true);
  // LAW-JURIS-1201 D: 1단계 = 서류 올리기(등록증 → 신청인 이름, 판결문 → 판결 요지)
  const [phase, setPhase] = useState<"intake" | "form">("intake");
  const [nameSrc, setNameSrc] = useState("");
  const [doneMsg, setDoneMsg] = useState("");
  const hide = hiddenRoles(p);
  const roles = PETITION.roles.filter((r) => !hide.includes(r.id));
  // 같은 유형에 연결된 확인 부탁이 여러 개면 한 줄로 합친다
  const asks = petitionLinks(p).filter((l) => l.role === role);
  const ask = asks.length ? { ...asks[0], ask: asks.map((l) => l.ask).join(" / ") } : undefined;
  // LAW-PAY-1201 선결제: 탄원 링크는 산 탄원서 부수만큼만
  const pay = usePay();
  const pending = isPending(p);
  const credit = pay.summary.petLeft;
  useEffect(() => { if (hide.includes(role) && roles[0]) setRole(roles[0].id); }, [hide.join(","), role]); // eslint-disable-line react-hooks/exhaustive-deps

  const resume = useResume("app", appSavedAt, clearApp);
  useEffect(() => {
    const prep = loadPrep();
    setP(prep);
    if (sessionChosen("intake.pet")) setPhase("form");
    const sv = loadStmt<{ input?: { jMeta?: JMeta; name?: string } }>();
    const ij = intakeOf(prep).jMeta as JMeta | undefined;
    if (sv?.input?.jMeta && (sv.input.jMeta.charge || sv.input.jMeta.order)) setJm(sv.input.jMeta);
    else if (ij && (ij.charge || ij.order)) setJm(ij);
    const o = loadOwner() as Owner | null;
    if (o) { setOwn(o); setName(o.sharedName || ""); if (o.summary) setSummary(o.summary); }
    else { const pn = intakeOf(prep).profile?.name || sv?.input?.name; if (pn) { setName(pn.slice(0, 40)); setNameSrc("필요서류 확인"); } }
    fetch("/api/review-prep", { cache: "no-store" }).then((r) => r.json()).then((j) => setAvail(!!j.available)).catch(() => setAvail(false));
  }, []);
  const auth = own ? `${own.caseId}.${own.ownerKey}` : "";
  const refresh = useCallback(async () => {
    if (!auth) return;
    try { const r = await rp<{ invites: Inv[] }>("list", {}, { owner: auth }); setList(r.invites); }
    catch (e) { const c = (e as { code?: string }).code; if (c === "not_owner") { saveOwner(null); setOwn(null); setList([]); setErr("저장된 요청 기록이 만료되었거나 지워졌습니다. 새로 링크를 만들어 주세요."); } else setErr("목록을 불러오지 못했습니다."); }
  }, [auth]);
  useEffect(() => { if (avail) refresh(); }, [avail, refresh]);

  const linkOf = (id: string) => (own?.tokens?.[id] ? `${location.origin}/ko/review-prep/write#t=${own.tokens[id]}` : "");

  async function create() {
    setErr("");
    if (!name.trim()) { setErr("탄원인에게 보여 줄 신청인 이름을 적어 주세요."); return; }
    setBusy(true);
    try {
      let o = own;
      if (!o) {
        const c = await rp<{ caseId: string; ownerKey: string; exp: number }>("create_case");
        o = { caseId: c.caseId, ownerKey: c.ownerKey, exp: c.exp, tokens: {} };
      }
      const po = pay.summary.petOrder;
      if (!po) { setErr("탄원서 이용권이 없습니다. 위에서 탄원서 부수를 결제한 뒤 링크를 만들 수 있습니다."); setBusy(false); return; }
      const r = await rp<{ invite: Inv; token: string }>("invite", { role, label, sharedName: name.trim(), summary: sentSummary, hide }, { owner: `${o.caseId}.${o.ownerKey}`, pay: payHeader(po) });
      o = { ...o, sharedName: name.trim(), summary, tokens: { ...(o.tokens || {}), [r.invite.id]: r.token } };
      saveOwner(o); setOwn(o); setList((l) => [...l, r.invite]); setLabel("");
      void pay.refresh();
    } catch (e) {
      const c = (e as { code?: string }).code;
      setErr(c === "too_many" ? "링크는 12개까지 만들 수 있습니다." : c === "unavailable" ? "지금은 탄원 링크 기능을 쓸 수 없습니다." : c === "no_credit" || c === "pay_required" || c === "not_paid" ? "남은 탄원서 이용권이 없습니다. [탄원서 부수 추가 구매]로 부수를 늘려 주세요." : "링크를 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
      if (c === "no_credit") void pay.refresh();
    }
    setBusy(false);
  }
  async function revoke(id: string, after?: string) {
    if (!confirm(after ? "서버에 있는 이 탄원서 사본을 지금 지울까요? 내려받은 파일은 그대로 남고, 링크는 더 이상 열리지 않습니다." : "이 링크를 폐기할까요? 폐기하면 작성자가 더 이상 열 수 없고, 서버에 있는 작성 내용도 바로 지워집니다.")) return;
    try {
      await rp("delete_invite", { inviteId: id }, { owner: auth });
      setList((l) => l.filter((v) => v.id !== id)); setOpen((o) => ({ ...o, [id]: null }));
      if (own?.tokens?.[id]) { const t = { ...own.tokens }; delete t[id]; const o2 = { ...own, tokens: t }; saveOwner(o2); setOwn(o2); }
      setDone(after || "링크를 폐기하고 서버에 있던 작성 내용을 지웠습니다. 작성 전 링크였다면 탄원서 이용권 1부가 돌아왔습니다.");
      void pay.refresh();
    } catch { setErr("지우지 못했습니다. 잠시 뒤 다시 눌러 주세요."); }
  }
  async function view(id: string) {
    try { const r = await rp<{ letter: Doc }>("shared", { inviteId: id }, { owner: auth }); setOpen((o) => ({ ...o, [id]: r.letter })); } catch { setErr("공유된 문서를 불러오지 못했습니다."); }
  }
  async function wipe() {
    setDone("");
    if (!confirm("지금 모두 삭제할까요? 만든 링크와 서버에 저장된 탄원서·작성 중인 답변이 바로 지워지고 되돌릴 수 없습니다.")) return;
    let ok = true;
    try { await rp("delete_case", {}, { owner: auth }); } catch (e) { ok = (e as { code?: string }).code === "not_owner"; /* 이미 만료·삭제 */ }
    if (!ok) { setErr("서버에서 지우지 못했습니다. 잠시 뒤 다시 눌러 주세요."); return; }
    saveOwner(null); setOwn(null); setList([]); setOpen({}); setDlDone({});
    setDone("모두 삭제했습니다. 서버에 이 사건의 링크·탄원서·답변이 남아 있지 않습니다.");
  }
  async function copy(id: string) {
    const l = linkOf(id);
    try { await navigator.clipboard.writeText(l); setCopied(id); setTimeout(() => setCopied(""), 2500); } catch { prompt("링크를 길게 눌러 복사하세요", l); }
  }

  // 판결 요지 한 줄(가림 처리) — 체크했을 때만 탄원인에게 보이는 요약에 붙인다
  const jLine = jm ? maskSensitive(`판결 요지: ${[jm.charge, jm.order?.split(/\n/)[0]].filter(Boolean).join(" — ")}`).text.slice(0, 160) : "";
  const askLine = ask && useAsk ? `확인 부탁: ${ask.ask}` : "";
  const sentSummary = [summary.trim(), addJ && jLine ? jLine : "", askLine].filter(Boolean).join("\n").slice(0, 400);
  // 공유된 탄원서를 이 화면에서 볼 때만 신청인 정보(신분증에서 불러온 값)를 브라우저에서 끼워 넣는다 — 서버에는 없음
  const withApplicant = (d: Doc, maskNo: boolean): Doc => {
    const rows: Block[] = [];
    if (idv.nationality) rows.push({ t: "kv", k: "신청인 국적", v: idv.nationality });
    if (idv.birth) rows.push({ t: "kv", k: "신청인 생년월일", v: idv.birth });
    if (idv.arcNo) rows.push({ t: "kv", k: "신청인 외국인등록번호", v: maskNo ? maskTail(idv.arcNo, "arc") : idv.arcNo });
    if (idv.passportNo) rows.push({ t: "kv", k: "신청인 여권번호", v: maskNo ? maskTail(idv.passportNo, "passport") : idv.passportNo });
    if (!rows.length) return d;
    const i = d.blocks.findIndex((b) => b.t === "kv" && b.k === "신청인");
    if (i < 0) return d;
    return { ...d, blocks: [...d.blocks.slice(0, i + 1), ...rows, ...d.blocks.slice(i + 1)] };
  };

  if (resume.gate) return <div className="rp" id="rp-top" data-ready="1"><h1>가족·지인에게 탄원서 부탁하기</h1><Intro />{resume.note}{resume.gate}</div>;
  return (
    <div className="rp" id="rp-top" data-ready={avail === null ? "0" : "1"}>
      <nav className="rp-crumb"><a href="/ko">홈</a> &gt; <a href="/ko/review-prep">사범심사 준비 도구</a> &gt; 탄원서 요청</nav>
      <h1>가족·지인에게 탄원서 부탁하기</h1>
      <p className="rp-lead">탄원인 유형을 고르면 작성자별 링크가 만들어집니다. 링크를 복사해 직접 보내 주세요. 작성자가 직접 쓰고 확인한 탄원서만 여기서 내려받을 수 있습니다.</p>
      <Intro />
      {phase === "intake" ? (
        <DocIntake page="pet" selfName={name} onSkip={() => { markChosen("intake.pet"); setPhase("form"); }}
          already={name ? <p className="rp-banner ok" data-rp="intake-already">이미 채운 신청인 이름: {name}. 더 올릴 서류가 없으면 아래 ‘서류 없이 직접 입력하기’를 누르세요.</p> : undefined}
          onApply={(o) => {
            const np = applyIntakeToPrep(p, o); savePrep(np); setP(np);
            const nm = o.id.nameKo || o.id.nameEn;
            if (nm) { setName(nm.slice(0, 40)); setNameSrc(o.kinds.includes("arc") ? "외국인등록증" : "여권"); }
            if (o.id.nationality || o.id.birth || o.id.arcNo || o.id.passportNo) setIdv({ nationality: o.id.nationality, birth: o.id.birth, arcNo: o.id.arcNo, passportNo: o.id.passportNo });
            const j = o.judgment;
            if (j.charge || j.order) setJm({ ...(jm || {}), ...j } as JMeta);
            setDoneMsg(`서류에서 읽은 값을 채웠습니다${nm ? "(신청인 이름)" : ""}${j.charge || j.order ? " · 판결 요지는 아래 ‘판결 요지 한 줄’에서 넣을 수 있습니다(기본은 넣지 않음)" : ""}. 국적·생년월일·번호는 이 화면 메모리에만 있습니다.`);
            markChosen("intake.pet"); setPhase("form");
            return "";
          }} />
      ) : <>
      <div className="rp-card rp-intake-bar" data-rp="intake-bar">
        <span><b>1단계 서류 올리기</b> <span className="rp-small">— 등록증을 올리면 신청인 이름이 채워집니다</span></span>
        <button type="button" className="rp-btn sub" style={{ minHeight: 40, padding: "4px 12px" }} onClick={() => { setDoneMsg(""); setPhase("intake"); }} data-rp="intake-reopen">서류 올리기</button>
      </div>
      {doneMsg && <p className="rp-banner ok" role="status" data-rp="intake-done">{doneMsg}</p>}
      <UrgentPanel p={p} />
      {pending && <p className="rp-banner warn" data-rp="pending-note">{PENDING_NOTE} 탄원서는 처분이 나온 뒤 이용권을 결제하고 요청할 수 있습니다.</p>}
      {noticeButPending(p) && <div className="rp-banner urgent" data-rp="notice-pending"><p style={{ margin: 0 }}><b>{NOTICE_PENDING_NOTE}</b></p><div className="rp-btns" style={{ margin: "8px 0 0" }}><a className="rp-btn" href="/ko/urgent-consultation">긴급 상담 안내</a></div></div>}
      <PayPanel pay={pay} need="pet" pending={pending} />
      {needsVictimWarning(p) && <p className="rp-banner urgent" data-rp="victim-warning">{PETITION.victim_warning}</p>}
      <p className="rp-banner info">탄원인에게는 아래에 적은 <b>이름과 짧은 요약만</b> 보입니다. 반성문이나 다른 탄원인의 답변은 보이지 않습니다. 링크와 작성 내용은 <b>14일</b> 뒤 자동으로 지워지며, 아래 <b>[지금 모두 삭제]</b>로 언제든 바로 지울 수 있습니다. 탄원서를 내려받았으면 서버 사본을 바로 지우세요.</p>
      {resume.note}
      <p className="rp-small" data-rp="store-note">이 화면의 입력과 링크 관리 기록은 이 기기(브라우저)에만 저장되며 마지막 수정 후 {KEEP_DAYS}일이 지나면 자동으로 지워집니다.</p>
      {done && <p className="rp-banner ok" role="status" data-rp="deleted">{done}</p>}
      {avail === false && <p className="rp-banner warn" data-rp="unavailable">이 환경에서는 탄원 링크 기능이 꺼져 있습니다(검수용 미리보기에서만 동작).</p>}

      <section className="rp-card">
        <h2>탄원인에게 보여 줄 정보</h2>
        <div className="rp-q"><label htmlFor="rp-pn">신청인 이름(탄원인이 알아볼 이름)</label><input id="rp-pn" type="text" value={name} maxLength={40} onChange={(e) => { setName(e.target.value); setNameSrc(""); }} />
          {nameSrc && <p className="rp-fromdoc" data-rp="from-doc" data-id="name"><span className="rp-chip">{nameSrc}에서 읽음</span> 탄원인이 알아볼 이름인지 확인해 주세요.<button type="button" className="rp-btn sub" style={{ minHeight: 40, padding: "2px 12px", marginLeft: 6 }} onClick={() => setNameSrc("")} data-rp="from-doc-ok">맞아요</button></p>}</div>
        <div className="rp-q"><label htmlFor="rp-ps">짧은 요약(최소한만)</label><p className="rp-help">사건 내용을 자세히 적지 마세요. 탄원인이 알아야 할 최소한만 적습니다.</p><textarea id="rp-ps" maxLength={400} value={summary} onChange={(e) => setSummary(e.target.value)} /></div>
        <div className="rp-q" data-rp="jline">
          <label className="rp-opt"><input type="checkbox" data-rp="add-jline" disabled={!jLine} checked={addJ && !!jLine} onChange={(e) => setAddJ(e.target.checked)} /><span>요약에 판결 요지 한 줄 넣기(선택 — 기본은 넣지 않음)</span></label>
          {jLine ? <p className="rp-help" style={{ marginTop: 6 }}>넣을 문장: <q data-rp="jline-text">{jLine}</q> — 탄원인에게 그대로 보입니다. 꼭 필요할 때만 넣으세요.</p> : <p className="rp-help" style={{ marginTop: 6 }}>반성문 화면에서 판결문을 불러와 죄명·주문을 확인하면 쓸 수 있습니다.</p>}
        </div>
        {(idv.nationality || idv.birth || idv.arcNo || idv.passportNo) && (
          <div className="rp-card" data-rp="id-mem" style={{ background: "#f8f9fa" }}>
            <b>탄원서에 넣을 신청인 정보(이 화면에만 있음)</b>
            <ul style={{ paddingLeft: 20, margin: "6px 0" }}>
              {idv.nationality && <li>국적: {idv.nationality}</li>}
              {idv.birth && <li>생년월일: {idv.birth}</li>}
              {idv.arcNo && <li>외국인등록번호: {maskPreview ? maskTail(idv.arcNo, "arc") : idv.arcNo}</li>}
              {idv.passportNo && <li>여권번호: {maskPreview ? maskTail(idv.passportNo, "passport") : idv.passportNo}</li>}
            </ul>
            <label className="rp-opt"><input type="checkbox" checked={maskPreview} onChange={(e) => setMaskPreview(e.target.checked)} /><span>화면에서 번호 뒷자리 가리기</span></label>
            <label className="rp-opt" style={{ marginTop: 6 }}><input type="checkbox" checked={maskDoc} onChange={(e) => setMaskDoc(e.target.checked)} /><span>내려받는 문서에서도 번호 뒷자리 가리기</span></label>
            <button type="button" className="rp-btn warn" onClick={() => setIdv({})} data-rp="id-mem-clear">불러온 정보 지우기</button>
          </div>
        )}
      </section>

      <section className="rp-card">
        <h2>링크 만들기</h2>
        <div className="rp-opts" role="radiogroup" aria-label="탄원인 유형">
          {roles.map((r) => <label key={r.id} className="rp-opt"><input type="radio" name="rp-role" data-role={r.id} checked={role === r.id} onChange={() => setRole(r.id)} /><span>{r.label}</span></label>)}
        </div>
        {hide.length > 0 && <p className="rp-banner urgent" data-rp="victim-hidden">{PETITION.victim_hidden_note}</p>}
        {ask && (
          <div className="rp-q" data-rp="ask-line">
            <label className="rp-opt"><input type="checkbox" data-rp="use-ask" checked={useAsk} onChange={(e) => setUseAsk(e.target.checked)} /><span>필요서류에 적은 내용과 연결 — 이 탄원인에게 확인 부탁 한 줄 넣기</span></label>
            <p className="rp-help" style={{ marginTop: 6 }}>넣을 문장: <q data-rp="ask-text">확인 부탁: {ask.ask}</q> — 직접 보거나 기록으로 확인한 것만 적어 달라는 뜻입니다.</p>
          </div>
        )}
        <div className="rp-q"><label htmlFor="rp-pl">구분 이름(선택, 신청인만 봄 — 예: 어머니, 김 반장)</label><input id="rp-pl" type="text" maxLength={30} value={label} onChange={(e) => setLabel(e.target.value)} /></div>
        <p className={credit > 0 ? "rp-small" : "rp-banner warn"} data-rp="credit">{credit > 0 ? `남은 탄원서 이용권 ${credit}부 — 링크 1개에 1부를 씁니다. 작성 전 링크를 폐기하면 1부가 돌아옵니다.` : pending ? "형사절차가 끝난 뒤 탄원서 이용권을 결제하면 링크를 만들 수 있습니다." : "탄원서 이용권이 없습니다. 위 ‘완성본 이용권’에서 탄원서 부수를 결제하면 링크를 만들 수 있습니다."}</p>
        <button type="button" className="rp-btn" onClick={create} disabled={busy || avail === false || credit < 1 || pending || !!nameSrc} data-rp="create-link">{busy ? "만드는 중…" : "링크 만들기"}</button>
        {credit < 1 && !pending && pay.summary.petTotal > 0 && <a className="rp-btn sub" href="#rp-pay" data-rp="buy-more">탄원서 부수 추가 구매</a>}
        {err && <p className="rp-banner warn" role="alert">{err}</p>}
      </section>

      {list.length > 0 && (
        <section data-rp="links">
          <h2>보낸 링크 <button type="button" className="rp-btn sub" style={{ minHeight: 40, padding: "4px 12px", marginLeft: 8 }} onClick={refresh}>상태 새로고침</button></h2>
          {list.map((v) => (
            <div key={v.id} className="rp-row" data-invite={v.id} data-role={v.role} data-status={v.status}>
              <div className="nm">{ROLE_LABEL[v.role]}{v.label ? ` · ${v.label}` : ""} <span className="rp-small">— {STATUS_KO[v.status] || v.status}{v.editingAfterShare ? " (작성자가 다시 고치는 중 — 아래는 마지막으로 확인한 문안)" : ""}</span></div>
              {v.status !== "revoked" && (
                <div className="rp-link" style={{ marginTop: 8 }}>
                  {linkOf(v.id) ? <code data-rp="link">{linkOf(v.id)}</code> : <span className="rp-small">이 기기에서 만든 링크가 아니어서 주소를 다시 보여 줄 수 없습니다.</span>}
                  {linkOf(v.id) && <button type="button" className="rp-btn sub" onClick={() => copy(v.id)} data-rp="copy">{copied === v.id ? "복사됨" : "링크 복사"}</button>}
                  <button type="button" className="rp-btn warn" onClick={() => revoke(v.id)} data-rp="revoke">폐기(서버에서 삭제)</button>
                  {v.status === "shared" && <button type="button" className="rp-btn" onClick={() => view(v.id)} data-rp="view">공유된 탄원서 보기</button>}
                </div>
              )}
              {open[v.id] && (
                <div style={{ marginTop: 12 }}>
                  <DocView doc={pending ? { ...withApplicant(open[v.id]!, maskPreview), watermark: WM_PENDING, draft: true } : withApplicant(open[v.id]!, maskPreview)} />
                  {pending ? <p className="rp-banner warn" data-rp="dl-locked">형사절차가 끝난 뒤 완성본을 내려받을 수 있습니다(지금은 미리 준비 초안).</p> : (
                  <>
                  <p className="rp-banner warn" data-rp="refund-dl">완성본(Word·PDF)을 내려받으면 디지털 콘텐츠 특성상 이 탄원서 1부는 환불되지 않습니다.</p>
                  <Downloads doc={withApplicant(open[v.id]!, maskDoc)} note="문안은 작성자가 확인한 그대로입니다. 고쳐야 하면 작성자에게 다시 확인을 부탁하세요." onDone={() => setDlDone((d) => ({ ...d, [v.id]: true }))} askClear={{ onClear: () => { clearApp(); pauseSaving(); }, note: "필요서류 확인·반성문 입력과 이 기기의 탄원 링크 관리 기록이 지워집니다(서버의 탄원서 사본은 [서버 사본 바로 지우기]·[지금 모두 삭제]로 따로 지웁니다)." }}
                    beforeDl={async () => {
                      const ord = pay.orders.find((o) => o.orderId === v.orderId);
                      if (!dlDone[v.id] && !confirm(REFUND_CONFIRM)) return false;
                      if (ord) { try { await payApi("use_pet", { orderId: ord.orderId, p4: ord.p4, inviteId: v.id }); } catch { /* 기록 실패해도 문서는 이미 결제된 링크 */ } }
                      return true;
                    }} />
                  </>
                  )}
                  {dlDone[v.id] && (
                    <p className="rp-banner ok" data-rp="dl-done">내려받기가 끝났습니다. 서버에 있는 사본은 더 필요 없으면 바로 지우세요.
                      <button type="button" className="rp-btn warn" style={{ marginLeft: 8 }} onClick={() => revoke(v.id, "서버 사본을 지웠습니다. 내려받은 파일은 이 기기에만 있습니다.")} data-rp="delete-server-copy">서버 사본 바로 지우기</button>
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </section>
      )}
      {own && (
        <section className="rp-card" data-rp="wipe-box">
          <h2 style={{ marginTop: 0 }}>서버에 저장된 내용 지우기</h2>
          <p className="rp-help">이 사건으로 만든 모든 링크, 탄원인이 작성·공유한 탄원서를 서버에서 바로 지웁니다. 지우지 않아도 14일 뒤 자동으로 지워집니다.</p>
          <button type="button" className="rp-btn warn" onClick={wipe} data-rp="wipe">지금 모두 삭제</button>
        </section>
      )}
      </>}
    </div>
  );
}
