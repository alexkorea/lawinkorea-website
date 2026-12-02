// LAW-SABEOM-1201 / LAW-PAY-1201 — 서버 공용(탄원 링크 API·결제 API·AI API). 브라우저 번들에 넣지 않는다(route 에서만 import).
//  · SABEOM_ENABLED=1 과 KV·비밀키가 있는 환경(현재 Pages preview)에서만 동작.
//  · 로컬 개발(next dev)은 RP_DEV_MEMORY=1 일 때 메모리 KV 와 개발용 비밀값.
import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export type KV = {
  get(k: string): Promise<string | null>;
  put(k: string, v: string, o?: { expiration?: number; expirationTtl?: number }): Promise<void>;
  delete(k: string): Promise<void>;
  list(o: { prefix: string; limit?: number; cursor?: string }): Promise<{ keys: { name: string; expiration?: number }[]; list_complete: boolean; cursor?: string }>;
};
export type Env = {
  SABEOM_KV?: KV; SABEOM_SECRET?: string; SABEOM_ENABLED?: string;
  // 결제(LAW-PAY-1201)
  ADMIN_PW?: string; PAY_WEBHOOK_SECRET?: string;
  PAY_BANK_NAME?: string; PAY_BANK_ACCOUNT?: string; PAY_BANK_HOLDER?: string;
  PAY_PRICE?: string; PAY_KEEP_YEARS?: string; PAY_PENDING_DAYS?: string;
};

const mem = new Map<string, { v: string; exp?: number }>();
const memKV: KV = {
  get: async (k) => { const x = mem.get(k); if (!x) return null; if (x.exp && x.exp * 1000 < Date.now()) { mem.delete(k); return null; } return x.v; },
  put: async (k, v, o) => void mem.set(k, { v, exp: o?.expiration ?? (o?.expirationTtl ? Math.floor(Date.now() / 1000) + o.expirationTtl : undefined) }),
  delete: async (k) => void mem.delete(k),
  list: async ({ prefix }) => ({ keys: [...mem.entries()].filter(([k]) => k.startsWith(prefix)).map(([name, x]) => ({ name, expiration: x.exp })), list_complete: true }),
};

export function rpEnv(): Env | null {
  try {
    const e = getCloudflareContext().env as unknown as Env;
    if (e?.SABEOM_ENABLED === "1" && e.SABEOM_KV && e.SABEOM_SECRET) return e;
  } catch { /* CF 런타임 밖 */ }
  if (process.env.NODE_ENV !== "production" && process.env.RP_DEV_MEMORY === "1")
    return {
      SABEOM_KV: memKV, SABEOM_SECRET: "dev-only-secret", SABEOM_ENABLED: "1",
      ADMIN_PW: process.env.RP_DEV_ADMIN_PW || "dev-admin-pw", PAY_WEBHOOK_SECRET: process.env.RP_DEV_WEBHOOK || "dev-webhook-secret",
      PAY_BANK_NAME: "신한은행", PAY_BANK_ACCOUNT: "110-649-952854", PAY_BANK_HOLDER: "이원중",
    };
  return null;
}

export const enc = new TextEncoder();
export const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const fromB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
export const rid = (n = 16) => b64u(crypto.getRandomValues(new Uint8Array(n)));
export async function sha256(s: string) { return b64u(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))); }
export async function hmacKey(secret: string) { return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]); }
export async function hmacHex(secret: string, msg: string) {
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(msg)));
  return Array.from(sig, (x) => x.toString(16).padStart(2, "0")).join("");
}
/** 길이·내용이 같을 때만 true — 비교 시간이 내용에 따라 달라지지 않게 */
export function safeEq(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
export async function sign(secret: string, payload: object) {
  const p = b64u(enc.encode(JSON.stringify(payload)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(p)));
  return `${p}.${b64u(sig)}`;
}
export async function verifyTok<T extends { e: number }>(secret: string, token: string): Promise<T | null> {
  const [p, s] = token.split(".");
  if (!p || !s) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret), fromB64u(s) as BufferSource, enc.encode(p));
    if (!ok) return null;
    const o = JSON.parse(new TextDecoder().decode(fromB64u(p)));
    if (typeof o.e !== "number" || o.e < Date.now()) return null;
    return o as T;
  } catch { return null; }
}

export const J = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });
export const clip = (v: unknown, n: number) => String(v ?? "").slice(0, n);
export async function getJSON<T>(kv: KV, k: string): Promise<T | null> { const s = await kv.get(k); return s ? (JSON.parse(s) as T) : null; }
export const putJSON = (kv: KV, k: string, v: unknown, exp: number) => kv.put(k, JSON.stringify(v), { expiration: Math.floor(exp / 1000) });

// ── 탄원 초대 ────────────────────────────────────────────────────────────────
export type Invite = {
  c: string; role: string; label: string; sharedName: string; summary: string;
  status: "issued" | "draft" | "shared" | "revoked" | "withdrawn"; exp: number;
  draft?: unknown; draftAt?: string; shared?: unknown; sharedAt?: string; editingAfterShare?: boolean;
  /** LAW-PAY-1201: 이 링크를 발급한 주문(이용권) */ o?: string;
  /** 숨길 탄원인 유형(피해자와 같은 관계) — 탄원인이 유형을 바꿀 때 */ hide?: string[];
  /** 탄원인이 고른 유형(링크 유형과 다르면) */ wrole?: string;
};
export async function invitee(e: Env, req: Request): Promise<{ id: string; inv: Invite } | null> {
  const t = await verifyTok<{ c: string; i: string; r: string; e: number }>(e.SABEOM_SECRET!, req.headers.get("x-rp-token") || "");
  if (!t) return null;
  if (await e.SABEOM_KV!.get(`r:${t.i}`)) return null;
  const inv = await getJSON<Invite>(e.SABEOM_KV!, `i:${t.i}`);
  if (!inv || inv.c !== t.c || inv.status === "revoked" || inv.exp < Date.now()) return null;
  return { id: t.i, inv };
}

// ── 결제 주문(LAW-PAY-1201) ────────────────────────────────────────────────────
// 서버(KV)에는 주문번호·4자리·전화번호·입금자명·장수·금액·상태·시각만(+이용권 사용 수). 문서 내용은 저장하지 않는다.
export type OrderStatus = "pending" | "paid" | "review" | "cancelled";
export type Order = {
  id: string; code4: string; phone: string; name: string;
  stmt: number; pet: number; qty: number; amount: number;
  status: OrderStatus; createdAt: string; paidAt?: string; approvedBy?: "admin" | "auto"; cancelledAt?: string;
  /** 입금 확인 때 들어온 값(자동 승인·확인 필요) */ paidAmount?: number; depositor?: string; reviewReason?: string;
  /** 이용권 사용: 반성문 완성본을 처음 내려받은 시각, 발급한 탄원 링크 수, 탄원서 완성본 내려받은 링크 */
  stmtDlAt?: string; petIssued: number; petDl: string[];
};
export const PRICE_DEFAULT = 11000;
export const price = (e: Env) => { const n = Number(e.PAY_PRICE || PRICE_DEFAULT); return Number.isFinite(n) && n > 0 ? n : PRICE_DEFAULT; };
const keepMs = (e: Env) => (Number(e.PAY_KEEP_YEARS || 5) || 5) * 365 * 864e5;
const pendMs = (e: Env) => (Number(e.PAY_PENDING_DAYS || 14) || 14) * 864e5;
/** 보관: 결제 완료(·입금 확인 필요)는 세무 증빙용 5년, 미입금·취소는 14일 */
export function orderExp(e: Env, o: Order): number {
  // 입금이 있었던 주문(결제 완료·확인 필요·입금 뒤 환불 취소)은 세무 증빙으로 5년
  if (o.status === "paid" || o.status === "review" || o.paidAt) return Date.parse(o.paidAt || o.createdAt) + keepMs(e);
  if (o.status === "cancelled") return Date.parse(o.cancelledAt || o.createdAt) + pendMs(e);
  return Date.parse(o.createdAt) + pendMs(e);
}
export async function saveOrder(e: Env, o: Order) {
  const kv = e.SABEOM_KV!;
  const exp = orderExp(e, o);
  await kv.put(`o:${o.id}`, JSON.stringify(o), { expiration: Math.floor(exp / 1000) });
  // 4자리 → 주문번호(입금자명 뒤 4자리로 찾기)
  // 취소 주문도 늦은 입금을 '확인 필요'로 잡도록 보관 기간 동안 유지. 결제 완료되면 4자리를 풀어 다른 주문이 쓸 수 있게.
  if (o.status !== "paid") await kv.put(`o4:${o.code4}`, o.id, { expiration: Math.floor(Math.max(exp, Date.parse(o.createdAt) + pendMs(e)) / 1000) });
  else { const cur = await kv.get(`o4:${o.code4}`); if (cur === o.id) await kv.delete(`o4:${o.code4}`); }
}
export const getOrder = (e: Env, id: string) => (/^RP-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(id) ? getJSON<Order>(e.SABEOM_KV!, `o:${id}`) : Promise.resolve(null));
export const phoneDigits = (p: string) => p.replace(/\D/g, "");
/** 고객 확인 4자리: 전화번호를 적었으면 뒷4자리, 안 적었으면 입금자명 뒤 숫자 4자리 */
export const orderKey4 = (o: { phone?: string; code4: string }) => (phoneDigits(o.phone || "") ? phoneDigits(o.phone || "").slice(-4) : o.code4);
/** 고객 인증: 주문번호 + 전화번호 뒷4자리 (다른 기기에서 불러오기와 같은 방법). 틀린 시도는 주문별로 세어 막는다.
 *  LAW-PAY-1202(보스 9073 2): 전화번호는 선택 — 전화번호 없이 주문한 건은 입금자명 뒤 숫자 4자리(code4)로 확인한다. */
export async function orderAuth(e: Env, h: string): Promise<Order | null> {
  const [id, p4] = h.split(".");
  if (!id || !/^\d{4}$/.test(p4 || "")) return null;
  const kv = e.SABEOM_KV!;
  const fk = `of:${id}`;
  const fails = Number((await kv.get(fk)) || 0);
  if (fails >= 20) return null;
  const o = await getOrder(e, id);
  if (!o || orderKey4(o) !== p4) { if (o) await kv.put(fk, String(fails + 1), { expirationTtl: 3600 }); return null; }
  return o;
}
export const publicOrder = (o: Order) => ({ orderId: o.id, code4: o.code4, name: o.name, stmt: o.stmt, pet: o.pet, qty: o.qty, amount: o.amount, status: o.status, hasPhone: !!phoneDigits(o.phone || ""), createdAt: o.createdAt, paidAt: o.paidAt || null, stmtUsed: !!o.stmtDlAt, petIssued: o.petIssued, petDl: o.petDl.length });
