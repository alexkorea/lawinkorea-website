"use client";
import "./rp.css";
import { useCallback, useEffect, useState } from "react";
import { PETITION, emptyPrep, needsVictimWarning, type PrepState } from "../../lib/review-prep/rules";
import { loadPrep, loadOwner, saveOwner, type OwnerRef } from "../../lib/review-prep/store";
import { rp, ROLE_LABEL, STATUS_KO } from "../../lib/review-prep/api";
import type { Doc } from "../../lib/review-prep/doc-model";
import { UrgentPanel, DocView, Downloads } from "./ui";

type Inv = { id: string; role: string; label: string; status: string; exp: number; sharedAt: string | null; editingAfterShare: boolean };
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

  useEffect(() => {
    setP(loadPrep());
    const o = loadOwner() as Owner | null;
    if (o) { setOwn(o); setName(o.sharedName || ""); if (o.summary) setSummary(o.summary); }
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
      const r = await rp<{ invite: Inv; token: string }>("invite", { role, label, sharedName: name.trim(), summary }, { owner: `${o.caseId}.${o.ownerKey}` });
      o = { ...o, sharedName: name.trim(), summary, tokens: { ...(o.tokens || {}), [r.invite.id]: r.token } };
      saveOwner(o); setOwn(o); setList((l) => [...l, r.invite]); setLabel("");
    } catch (e) {
      const c = (e as { code?: string }).code;
      setErr(c === "too_many" ? "링크는 12개까지 만들 수 있습니다." : c === "unavailable" ? "지금은 탄원 링크 기능을 쓸 수 없습니다." : "링크를 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
    }
    setBusy(false);
  }
  async function revoke(id: string) {
    if (!confirm("이 링크를 폐기할까요? 폐기하면 작성자가 더 이상 열 수 없고, 작성 내용도 지워집니다.")) return;
    try { await rp("revoke", { inviteId: id }, { owner: auth }); refresh(); setOpen((o) => ({ ...o, [id]: null })); } catch { setErr("폐기하지 못했습니다."); }
  }
  async function view(id: string) {
    try { const r = await rp<{ letter: Doc }>("shared", { inviteId: id }, { owner: auth }); setOpen((o) => ({ ...o, [id]: r.letter })); } catch { setErr("공유된 문서를 불러오지 못했습니다."); }
  }
  async function wipe() {
    if (!confirm("만든 링크와 서버에 저장된 탄원서를 모두 지울까요?")) return;
    try { await rp("delete_case", {}, { owner: auth }); } catch { /* 이미 만료 */ }
    saveOwner(null); setOwn(null); setList([]); setOpen({});
  }
  async function copy(id: string) {
    const l = linkOf(id);
    try { await navigator.clipboard.writeText(l); setCopied(id); setTimeout(() => setCopied(""), 2500); } catch { prompt("링크를 길게 눌러 복사하세요", l); }
  }

  return (
    <div className="rp" id="rp-top" data-ready={avail === null ? "0" : "1"}>
      <nav className="rp-crumb"><a href="/ko">홈</a> &gt; <a href="/ko/review-prep">사범심사 준비 도구</a> &gt; 탄원서 요청</nav>
      <h1>가족·지인에게 탄원서 부탁하기</h1>
      <p className="rp-lead">탄원인 유형을 고르면 작성자별 링크가 만들어집니다. 링크를 복사해 직접 보내 주세요. 작성자가 직접 쓰고 확인한 탄원서만 여기서 내려받을 수 있습니다.</p>
      <UrgentPanel p={p} />
      {needsVictimWarning(p) && <p className="rp-banner urgent" data-rp="victim-warning">{PETITION.victim_warning}</p>}
      <p className="rp-banner info">탄원인에게는 아래에 적은 <b>이름과 짧은 요약만</b> 보입니다. 반성문이나 다른 탄원인의 답변은 보이지 않습니다. 링크와 작성 내용은 30일 뒤 자동으로 지워집니다.</p>
      {avail === false && <p className="rp-banner warn" data-rp="unavailable">이 환경에서는 탄원 링크 기능이 꺼져 있습니다(검수용 미리보기에서만 동작).</p>}

      <section className="rp-card">
        <h2>탄원인에게 보여 줄 정보</h2>
        <div className="rp-q"><label htmlFor="rp-pn">신청인 이름(탄원인이 알아볼 이름)</label><input id="rp-pn" type="text" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></div>
        <div className="rp-q"><label htmlFor="rp-ps">짧은 요약(최소한만)</label><p className="rp-help">사건 내용을 자세히 적지 마세요. 탄원인이 알아야 할 최소한만 적습니다.</p><textarea id="rp-ps" maxLength={400} value={summary} onChange={(e) => setSummary(e.target.value)} /></div>
      </section>

      <section className="rp-card">
        <h2>링크 만들기</h2>
        <div className="rp-opts" role="radiogroup" aria-label="탄원인 유형">
          {PETITION.roles.map((r) => <label key={r.id} className="rp-opt"><input type="radio" name="rp-role" data-role={r.id} checked={role === r.id} onChange={() => setRole(r.id)} /><span>{r.label}</span></label>)}
        </div>
        <div className="rp-q"><label htmlFor="rp-pl">구분 이름(선택, 신청인만 봄 — 예: 어머니, 김 반장)</label><input id="rp-pl" type="text" maxLength={30} value={label} onChange={(e) => setLabel(e.target.value)} /></div>
        <button type="button" className="rp-btn" onClick={create} disabled={busy || avail === false} data-rp="create-link">{busy ? "만드는 중…" : "링크 만들기"}</button>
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
                  <button type="button" className="rp-btn warn" onClick={() => revoke(v.id)} data-rp="revoke">폐기</button>
                  {v.status === "shared" && <button type="button" className="rp-btn" onClick={() => view(v.id)} data-rp="view">공유된 탄원서 보기</button>}
                </div>
              )}
              {open[v.id] && (
                <div style={{ marginTop: 12 }}>
                  <DocView doc={open[v.id]!} />
                  <Downloads doc={open[v.id]!} note="문안은 작성자가 확인한 그대로입니다. 고쳐야 하면 작성자에게 다시 확인을 부탁하세요." />
                </div>
              )}
            </div>
          ))}
          <button type="button" className="rp-btn warn" onClick={wipe} data-rp="wipe">모든 링크와 저장 내용 지우기</button>
        </section>
      )}
    </div>
  );
}
