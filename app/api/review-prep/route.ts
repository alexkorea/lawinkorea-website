// LAW-SABEOM-1201 — 탄원 링크 API (계정 시스템이 없어 서명 토큰 + KV).
//  · 저장: KV(SABEOM_KV) — 모든 키 14일 뒤 자동 삭제(expiration, LAW-UPLOAD-1201 보스 8693: 30→14일). 신청인 필요서류·반성문은 서버에 오지 않는다.
//  · 즉시 삭제: 신청인 delete_case(사건 전체 — c:·i: 키 모두 지우고 남기는 키 없음), delete_invite(링크 하나), 탄원인 p_delete(자기 답변).
//    폐기 표시(r:) 키도 남기지 않는다 — 토큰은 i: 키가 없으면 그 자체로 무효.
//  · 신청인 인증: x-rp-owner: <caseId>.<ownerKey>  (ownerKey 는 SHA-256 해시로만 저장)
//  · 탄원인 인증: x-rp-token: HMAC-SHA256 서명 토큰(caseId·inviteId·역할·만료) + KV 상태(폐기 목록 r:<id>)
//  · 탄원인은 자기 초대 1건만 읽고 쓴다 — 반성문·다른 탄원인 답변은 어떤 경로로도 내주지 않는다.
//  · 로그에 사건 내용·토큰을 남기지 않는다(console 출력 없음). 토큰은 URL 이 아니라 헤더로만 받는다.
//  · SABEOM_ENABLED=1 과 KV·비밀키가 있는 환경(현재 Pages preview)에서만 동작, 그 밖에는 503.
import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = "force-dynamic";

type KV = {
  get(k: string): Promise<string | null>;
  put(k: string, v: string, o?: { expiration?: number }): Promise<void>;
  delete(k: string): Promise<void>;
};
type Env = { SABEOM_KV?: KV; SABEOM_SECRET?: string; SABEOM_ENABLED?: string };

const TTL_DAYS = 14;
const MAX_BODY = 64 * 1024;
const MAX_INVITES = 12;
const ROLES = ["parent", "spouse", "family", "coworker", "employer", "friend"];

// 로컬 개발(next dev) 전용 메모리 저장소 — RP_DEV_MEMORY=1 일 때만
const mem = new Map<string, string>();
const memKV: KV = { get: async (k) => mem.get(k) ?? null, put: async (k, v) => void mem.set(k, v), delete: async (k) => void mem.delete(k) };

function env(): Env | null {
  try {
    const e = getCloudflareContext().env as unknown as Env;
    if (e?.SABEOM_ENABLED === "1" && e.SABEOM_KV && e.SABEOM_SECRET) return e;
  } catch { /* CF 런타임 밖 */ }
  if (process.env.NODE_ENV !== "production" && process.env.RP_DEV_MEMORY === "1") return { SABEOM_KV: memKV, SABEOM_SECRET: "dev-only-secret", SABEOM_ENABLED: "1" };
  return null;
}

const enc = new TextEncoder();
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const rid = (n = 16) => b64u(crypto.getRandomValues(new Uint8Array(n)));
async function sha256(s: string) { return b64u(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))); }
async function hmacKey(secret: string) { return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]); }
async function sign(secret: string, payload: object) {
  const p = b64u(enc.encode(JSON.stringify(payload)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(p)));
  return `${p}.${b64u(sig)}`;
}
async function verify(secret: string, token: string): Promise<{ c: string; i: string; r: string; e: number } | null> {
  const [p, s] = token.split(".");
  if (!p || !s) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret), fromB64u(s) as BufferSource, enc.encode(p));
    if (!ok) return null;
    const o = JSON.parse(new TextDecoder().decode(fromB64u(p)));
    if (typeof o.e !== "number" || o.e < Date.now()) return null;
    return o;
  } catch { return null; }
}

const J = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });
const clip = (v: unknown, n: number) => String(v ?? "").slice(0, n);

type CaseRec = { ok: string; exp: number; invites: string[] };
type Invite = { c: string; role: string; label: string; sharedName: string; summary: string; status: "issued" | "draft" | "shared" | "revoked" | "withdrawn"; exp: number; draft?: unknown; draftAt?: string; shared?: unknown; sharedAt?: string; editingAfterShare?: boolean };

async function getJSON<T>(kv: KV, k: string): Promise<T | null> { const s = await kv.get(k); return s ? (JSON.parse(s) as T) : null; }
const putJSON = (kv: KV, k: string, v: unknown, exp: number) => kv.put(k, JSON.stringify(v), { expiration: Math.floor(exp / 1000) });

async function owner(e: Env, req: Request): Promise<{ id: string; rec: CaseRec } | null> {
  const h = req.headers.get("x-rp-owner") || "";
  const [id, key] = h.split(".");
  if (!id || !key) return null;
  const rec = await getJSON<CaseRec>(e.SABEOM_KV!, `c:${id}`);
  if (!rec || rec.exp < Date.now() || rec.ok !== (await sha256(key))) return null;
  return { id, rec };
}
async function invitee(e: Env, req: Request): Promise<{ id: string; inv: Invite } | null> {
  const t = await verify(e.SABEOM_SECRET!, req.headers.get("x-rp-token") || "");
  if (!t) return null;
  if (await e.SABEOM_KV!.get(`r:${t.i}`)) return null; // 폐기 목록
  const inv = await getJSON<Invite>(e.SABEOM_KV!, `i:${t.i}`);
  if (!inv || inv.c !== t.c || inv.status === "revoked" || inv.exp < Date.now()) return null;
  return { id: t.i, inv };
}
const publicInvite = (id: string, v: Invite) => ({ id, role: v.role, label: v.label, status: v.status, exp: v.exp, sharedAt: v.sharedAt || null, editingAfterShare: !!v.editingAfterShare });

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
    if (op === "p_get") return J({ role: inv.role, sharedName: inv.sharedName, summary: inv.summary, status: inv.status, exp: inv.exp, draft: inv.draft ?? null, shared: inv.shared ?? null });
    if (op === "p_save" || op === "p_share") {
      const now = new Date().toISOString();
      inv.draft = body.draft ?? null;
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
      const clean: Invite = { c: inv.c, role: inv.role, label: inv.label, sharedName: inv.sharedName, summary: inv.summary, status: "withdrawn", exp: inv.exp };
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
    const iid = rid(12);
    const inv: Invite = { c: caseId, role, label: clip(body.label, 30), sharedName, summary: clip(body.summary, 400), status: "issued", exp: rec.exp };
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
