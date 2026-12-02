"use client";
// LAW-PAY-1201 — 사범심사 도구 주문 관리(사무소 전용, /ko/review-prep/admin). 비밀번호 = env ADMIN_PW.
//  주문 목록·[승인]·[취소]. 관리 토큰은 이 탭(sessionStorage)에만, 12시간 뒤 만료.
import "./rp.css";
import { useCallback, useEffect, useState } from "react";
import { won } from "../../lib/review-prep/pay";

type AOrder = { orderId: string; code4: string; name: string; phone: string; stmt: number; pet: number; qty: number; amount: number; status: string; createdAt: string; paidAt: string | null; approvedBy: string | null; paidAmount: number | null; depositor: string | null; reviewReason: string | null; stmtUsed: boolean; petIssued: number; petDl: number; cancelledAt: string | null };
const ST: Record<string, string> = { pending: "입금 대기", paid: "결제 완료", review: "확인 필요", cancelled: "취소" };
const TK = "rp.admin.token";
const fmt = (s: string | null) => (s ? new Date(s).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", hour12: false }) : "");

async function api<T>(op: string, body: Record<string, unknown>, token?: string): Promise<T> {
  const h: Record<string, string> = { "content-type": "application/json" };
  if (token) h["x-rp-admin"] = token;
  const r = await fetch("/api/review-prep/pay", { method: "POST", headers: h, body: JSON.stringify({ op, ...body }), cache: "no-store" });
  const j = await r.json().catch(() => ({ error: "bad_response" }));
  if (!r.ok) throw Object.assign(new Error(j.error), { code: j.error });
  return j as T;
}

export default function AdminApp() {
  const [token, setToken] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [list, setList] = useState<AOrder[]>([]);
  const [filter, setFilter] = useState("open");
  const [busy, setBusy] = useState("");
  useEffect(() => { try { setToken(sessionStorage.getItem(TK) || ""); } catch { /* */ } }, []);
  const load = useCallback(async (t = token) => {
    if (!t) return;
    setBusy("list"); setErr("");
    try { const j = await api<{ orders: AOrder[] }>("admin_list", {}, t); setList(j.orders); }
    catch (e) { if ((e as { code?: string }).code === "not_admin") { setToken(""); try { sessionStorage.removeItem(TK); } catch { /* */ } setErr("다시 로그인해 주세요."); } else setErr("목록을 불러오지 못했습니다."); }
    setBusy("");
  }, [token]);
  useEffect(() => { if (token) void load(token); }, [token, load]);

  async function login() {
    setErr("");
    try { const j = await api<{ token: string }>("admin_login", { pw }); setToken(j.token); setPw(""); try { sessionStorage.setItem(TK, j.token); } catch { /* */ } }
    catch (e) { const c = (e as { code?: string }).code; setErr(c === "locked" ? "잠시 뒤 다시 시도해 주세요(여러 번 틀림)." : c === "admin_disabled" ? "관리 비밀번호가 설정되지 않았습니다." : "비밀번호가 맞지 않습니다."); }
  }
  async function act(op: "admin_approve" | "admin_cancel", o: AOrder) {
    const q = op === "admin_approve"
      ? `주문 ${o.orderId}\n입금자명 ${o.name}${o.code4} · ${won(o.amount)}${o.paidAmount != null && o.paidAmount !== o.amount ? `\n(입금 확인 금액 ${won(o.paidAmount)} — 주문 금액과 다름)` : ""}\n\n입금을 확인했고 승인할까요?`
      : `주문 ${o.orderId} 를 취소할까요?${o.status === "paid" ? "\n(결제 완료 건 — 환불한 경우에만)" : ""}`;
    if (!confirm(q)) return;
    setBusy(o.orderId);
    try { await api(op, { orderId: o.orderId }, token); await load(); }
    catch (e) { setErr((e as { code?: string }).code === "used" ? "이미 완성본을 내려받은 주문은 취소할 수 없습니다." : "처리하지 못했습니다."); }
    setBusy("");
  }
  const shown = list.filter((o) => (filter === "open" ? o.status === "pending" || o.status === "review" : filter === "all" ? true : o.status === filter));

  return (
    <div className="rp rp-admin" id="rp-top">
      <h1>사범심사 도구 — 주문 관리</h1>
      <p className="rp-small">사무소 전용 화면입니다. 주문에는 주문번호·4자리·입금자명·전화번호(고객이 적은 경우만)·부수·금액·상태·시각만 있습니다(문서 내용 없음). 전화번호가 없는 주문은 입금자명(이름+4자리)으로 확인합니다. 결제 완료 건은 5년, 미입금 주문은 14일 뒤 자동 삭제됩니다.</p>
      {!token ? (
        <section className="rp-card" data-rp="admin-login">
          <div className="rp-q"><label htmlFor="rp-apw">관리 비밀번호</label><input id="rp-apw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void login(); }} /></div>
          <button type="button" className="rp-btn" onClick={login} data-rp="admin-login-btn">로그인</button>
        </section>
      ) : (
        <>
          <div className="rp-btns">
            {[["open", "처리할 주문(입금 대기·확인 필요)"], ["paid", "결제 완료"], ["cancelled", "취소"], ["all", "전체"]].map(([v, l]) => (
              <button key={v} type="button" className={filter === v ? "rp-btn" : "rp-btn sub"} onClick={() => setFilter(v)} data-filter={v}>{l}</button>
            ))}
            <button type="button" className="rp-btn sub" onClick={() => load()} disabled={busy === "list"} data-rp="admin-refresh">{busy === "list" ? "불러오는 중…" : "새로고침"}</button>
            <button type="button" className="rp-btn warn" onClick={() => { setToken(""); try { sessionStorage.removeItem(TK); } catch { /* */ } }}>로그아웃</button>
          </div>
          <div className="rp-admin-wrap">
            <table data-rp="admin-table">
              <thead><tr><th>주문번호 · 시각</th><th>입금자명</th><th>전화번호(선택)</th><th>부수 · 금액</th><th>상태</th><th>처리</th></tr></thead>
              <tbody>
                {shown.map((o) => (
                  <tr key={o.orderId} data-order={o.orderId} data-status={o.status}>
                    <td><b>{o.orderId}</b><br /><span className="rp-small">{fmt(o.createdAt)}</span></td>
                    <td><b>{o.name}{o.code4}</b>{o.depositor && o.depositor !== `${o.name}${o.code4}` ? <><br /><span className="rp-small">통장 표시: {o.depositor}</span></> : null}</td>
                    <td>{o.phone || "—"}</td>
                    <td>{[o.stmt ? `반성문 ${o.stmt}` : "", o.pet ? `탄원서 ${o.pet}` : ""].filter(Boolean).join(" + ")}<br /><b>{won(o.amount)}</b>{o.paidAmount != null && o.paidAmount !== o.amount ? <><br /><span style={{ color: "#b00020" }}>입금 {won(o.paidAmount)}</span></> : null}</td>
                    <td data-rp="admin-status">{ST[o.status] || o.status}{o.reviewReason ? <><br /><span className="rp-small" style={{ color: "#b00020" }}>{o.reviewReason}</span></> : null}{o.paidAt ? <><br /><span className="rp-small">{o.approvedBy === "auto" ? "자동 승인" : "수동 승인"} {fmt(o.paidAt)}</span></> : null}{o.status === "paid" ? <><br /><span className="rp-small">사용: {o.stmtUsed ? "반성문 받음" : "반성문 미사용"} · 링크 {o.petIssued}/{o.pet} · 탄원서 받음 {o.petDl}</span></> : null}</td>
                    <td>
                      {o.status !== "paid" && <button type="button" className="rp-btn" disabled={busy === o.orderId} onClick={() => act("admin_approve", o)} data-rp="admin-approve">승인</button>}{" "}
                      {o.status !== "cancelled" && <button type="button" className="rp-btn warn" disabled={busy === o.orderId} onClick={() => act("admin_cancel", o)} data-rp="admin-cancel">취소</button>}
                    </td>
                  </tr>
                ))}
                {!shown.length && <tr><td colSpan={6} className="rp-small">해당하는 주문이 없습니다.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
      {err && <p className="rp-banner warn" role="alert">{err}</p>}
    </div>
  );
}
