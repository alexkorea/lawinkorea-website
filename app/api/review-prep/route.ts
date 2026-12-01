// LAW-SABEOM-1201 — 탄원 링크 API (계정 시스템이 없어 서명 토큰 + KV).
//  · 저장: KV(SABEOM_KV) — 모든 키 14일 뒤 자동 삭제(expiration, LAW-UPLOAD-1201 보스 8693: 30→14일). 신청인 필요서류·반성문은 서버에 오지 않는다.
//  · 즉시 삭제: 신청인 delete_case(사건 전체 — c:·i: 키 모두 지우고 남기는 키 없음), delete_invite(링크 하나), 탄원인 p_delete(자기 답변).
//    폐기 표시(r:) 키도 남기지 않는다 — 토큰은 i: 키가 없으면 그 자체로 무효.
//  · 신청인 인증: x-rp-owner: <caseId>.<ownerKey>  (ownerKey 는 SHA-256 해시로만 저장)
//  · 탄원인 인증: x-rp-token: HMAC-SHA256 서명 토큰(caseId·inviteId·역할·만료) + KV 상태(폐기 목록 r:<id>)
//  · 탄원인은 자기 초대 1건만 읽고 쓴다 — 반성문·다른 탄원인 답변은 어떤 경로로도 내주지 않는다.
//  · 로그에 사건 내용·토큰을 남기지 않는다(console 출력 없음). 토큰은 URL 이 아니라 헤더로만 받는다.
//  · SABEOM_ENABLED=1 과 KV·비밀키가 있는 환경(현재 Pages preview)에서만 동작, 그 밖에는 503.
//  · LAW-PAY-1201(보스 8786 선결제): 탄원 링크는 결제 승인된 주문의 탄원서 부수만큼만 발급(x-rp-pay: <주문번호>.<전화 뒷4자리>).
//    작성 전(issued) 링크를 폐기하면 그 부수는 돌아온다. 탄원인 화면은 결제와 무관(가격·결제 정보를 내주지 않음).
import { rpEnv as env, J, clip, rid, sha256, sign, getJSON, putJSON, invitee, orderAuth, saveOrder, getOrder, type KV, type Env, type Invite } from "../../lib/review-prep/server";

export const dynamic = "force-dynamic";

const TTL_DAYS = 14;
const MAX_BODY = 64 * 1024;
const MAX_INVITES = 12;
const ROLES = ["parent", "spouse", "family", "coworker", "employer", "friend"];

type CaseRec = { ok: string; exp: number; invites: string[] };

async function owner(e: Env, req: Request): Promise<{ id: string; rec: CaseRec } | null> {
  const h = req.headers.get("x-rp-owner") || "";
  const [id, key] = h.split(".");
  if (!id || !key) return null;
  const rec = await getJSON<CaseRec>(e.SABEOM_KV!, `c:${id}`);
  if (!rec || rec.exp < Date.now() || rec.ok !== (await sha256(key))) return null;
  return { id, rec };
}
const publicInvite = (id: string, v: Invite) => ({ id, role: v.wrole || v.role, label: v.label, status: v.status, exp: v.exp, sharedAt: v.sharedAt || null, editingAfterShare: !!v.editingAfterShare, orderId: v.o || null });

export async function GET() {
  return J({ available: !!env() });
}

export async function POST(req: Request) {
  const e = env();
  if (!e) return J({ error: "unavailable" }, 503);
  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_BODY) return J({ error: "too_large" }, 413);
  let body: Record<string, unknown>;
  try {
    const txt = await req.text();
    if (txt.length > MAX_BODY) return J({ error: "too_large" }, 413);
    body = JSON.parse(txt || "{}");
  } catch { return J({ error: "bad_json" }, 400); }
  const kv = e.SABEOM_KV!;
  const op = String(body.op || "");

  if (op === "create_case") {
    const id = rid(12), key = rid(24), exp = Date.now() + TTL_DAYS * 864e5;
    await putJSON(kv, `c:${id}`, { ok: await sha256(key), exp, invites: [] } satisfies CaseRec, exp);
    return J({ caseId: id, ownerKey: key, exp });
  }

  if (op.startsWith("p_")) {
    const me = await invitee(e, req);
    if (!me) return J({ error: "invalid_link" }, 403);
    const { id, inv } = me;
    if (op === "p_get") return J({ role: inv.role, wrole: inv.wrole || null, hide: inv.hide || [], sharedName: inv.sharedName, summary: inv.summary, status: inv.status, exp: inv.exp, draft: inv.draft ?? null, shared: inv.shared ?? null });
    if (op === "p_save" || op === "p_share") {
      const now = new Date().toISOString();
      inv.draft = body.draft ?? null;
      // 탄원인이 유형을 바꿨으면(숨긴 유형 제외) 기록
      const wr = String((body.draft as { role?: string } | null)?.role || "");
      if (wr && ROLES.includes(wr) && !(inv.hide || []).includes(wr)) inv.wrole = wr === inv.role ? undefined : wr;
      inv.draftAt = now;
      if (op === "p_share") {
        if (!body.confirm) return J({ error: "confirm_required" }, 400);
        inv.shared = body.letter ?? null;
        inv.sharedAt = now;
        inv.status = "shared";
        inv.editingAfterShare = false;
      } else if (inv.status === "shared") inv.editingAfterShare = true; // 확인 끝난 문안은 작성자가 다시 확인해야 바뀐다
      else inv.status = "draft";
      await putJSON(kv, `i:${id}`, inv, inv.exp);
      return J({ ok: true, status: inv.status, sharedAt: inv.sharedAt || null, editingAfterShare: !!inv.editingAfterShare });
    }
    if (op === "p_delete") {
      // 탄원인이 자기 답변(임시 저장·공유본)을 서버에서 바로 지운다. 초대 자체(신청인이 만든 링크)는 남는다.
      const clean: Invite = { c: inv.c, role: inv.role, label: inv.label, sharedName: inv.sharedName, summary: inv.summary, status: "withdrawn", exp: inv.exp, o: inv.o, hide: inv.hide };
      await putJSON(kv, `i:${id}`, clean, inv.exp);
      return J({ ok: true, status: "withdrawn" });
    }
    return J({ error: "bad_op" }, 400);
  }

  const o = await owner(e, req);
  if (!o) return J({ error: "not_owner" }, 403);
  const { id: caseId, rec } = o;

  if (op === "invite") {
    const role = String(body.role || "");
    if (!ROLES.includes(role)) return J({ error: "bad_role" }, 400);
    if (rec.invites.length >= MAX_INVITES) return J({ error: "too_many" }, 400);
    const sharedName = clip(body.sharedName, 40).trim();
    if (!sharedName) return J({ error: "name_required" }, 400);
    // 선결제(보스 8786): 승인된 주문의 남은 탄원서 부수가 있어야 발급
    const order = await orderAuth(e, req.headers.get("x-rp-pay") || "");
    if (!order) return J({ error: "pay_required" }, 402);
    if (order.status !== "paid") return J({ error: "not_paid", status: order.status }, 402);
    if (order.petIssued >= order.pet) return J({ error: "no_credit", pet: order.pet, petIssued: order.petIssued }, 402);
    order.petIssued += 1;
    await saveOrder(e, order);
    const hide = Array.isArray(body.hide) ? (body.hide as unknown[]).map(String).filter((x) => ROLES.includes(x)) : [];
    const iid = rid(12);
    const inv: Invite = { c: caseId, role, label: clip(body.label, 30), sharedName, summary: clip(body.summary, 400), status: "issued", exp: rec.exp, o: order.id, hide };
    await putJSON(kv, `i:${iid}`, inv, rec.exp);
    rec.invites.push(iid);
    await putJSON(kv, `c:${caseId}`, rec, rec.exp);
    const token = await sign(e.SABEOM_SECRET!, { c: caseId, i: iid, r: role, e: rec.exp });
    return J({ invite: publicInvite(iid, inv), token });
  }
  if (op === "list") {
    const list = [];
    for (const iid of rec.invites) { const v = await getJSON<Invite>(kv, `i:${iid}`); if (v) list.push(publicInvite(iid, v)); }
    return J({ invites: list, exp: rec.exp });
  }
  if (op === "delete_case") {
    for (const x of rec.invites) { await kv.delete(`i:${x}`); await kv.delete(`r:${x}`); }
    await kv.delete(`c:${caseId}`);
    return J({ ok: true, deleted: rec.invites.length + 1 });
  }
  const iid = String(body.inviteId || "");
  if (!rec.invites.includes(iid)) return J({ error: "not_found" }, 404);
  const inv = await getJSON<Invite>(kv, `i:${iid}`);
  if (!inv) return J({ error: "not_found" }, 404);
  if (op === "revoke" || op === "delete_invite") {
    // 폐기 = 서버 사본 삭제: 초대 기록(이름·요약·답변)을 통째로 지우고 목록에서 뺀다
    // 작성 전(issued) 링크면 이용권 1부를 돌려준다(LAW-PAY-1201)
    if (inv.status === "issued" && inv.o) {
      const ord = await getOrder(e, inv.o);
      if (ord && ord.petIssued > 0 && !ord.petDl.includes(iid)) { ord.petIssued -= 1; await saveOrder(e, ord); }
    }
    await kv.delete(`i:${iid}`);
    await kv.delete(`r:${iid}`);
    rec.invites = rec.invites.filter((x) => x !== iid);
    await putJSON(kv, `c:${caseId}`, rec, rec.exp);
    return J({ ok: true });
  }
  if (op === "shared") {
    if (inv.status === "revoked" || !inv.shared) return J({ error: "not_shared" }, 404);
    return J({ letter: inv.shared, sharedAt: inv.sharedAt, editingAfterShare: !!inv.editingAfterShare });
  }
  return J({ error: "bad_op" }, 400);
}
