// LAW-PAY-1201 — 입금 자동 승인 API(맥2 은행 입금 자동확인 연동용). 설명서: ~/law_sabeom/PAY_WEBHOOK.md
//  POST /api/review-prep/pay/confirm
//  헤더: x-rp-timestamp: 유닉스 초, x-rp-signature: sha256=<hex HMAC-SHA256(PAY_WEBHOOK_SECRET, `${timestamp}.${원문 본문}`)>
//  본문: { orderId? , code4? , amount, depositorName, paidAt }  — orderId 나 code4 중 하나(둘 다 없으면 입금자명 끝 4자리로 찾음)
//  · 서명이 틀리거나 시각이 5분 넘게 어긋나면 403(주문을 건드리지 않음).
//  · 금액이 주문과 다르면 자동 승인하지 않고 '확인 필요'(review)로 표시 → 409.
//  · 이미 승인된 주문이면 200 already:true(같은 입금을 두 번 보내도 안전).
//  · 취소된 주문에 입금이 오면 '확인 필요'로 바꾸고 409(관리 화면에서 확인).
import { rpEnv as env, J, hmacHex, safeEq, getOrder, saveOrder, publicOrder, type Order } from "../../../../lib/review-prep/server";

export const dynamic = "force-dynamic";
const MAX_BODY = 4 * 1024;
const SKEW_S = 300;

export async function POST(req: Request) {
  const e = env();
  if (!e) return J({ error: "unavailable" }, 503);
  if (!e.PAY_WEBHOOK_SECRET) return J({ error: "webhook_disabled" }, 503);
  const raw = await req.text();
  if (raw.length > MAX_BODY) return J({ error: "too_large" }, 413);
  const ts = req.headers.get("x-rp-timestamp") || "";
  const sigH = (req.headers.get("x-rp-signature") || "").replace(/^sha256=/, "").toLowerCase();
  const now = Math.floor(Date.now() / 1000);
  if (!/^\d{9,11}$/.test(ts) || Math.abs(now - Number(ts)) > SKEW_S) return J({ error: "bad_signature", reason: "timestamp" }, 403);
  const want = await hmacHex(e.PAY_WEBHOOK_SECRET, `${ts}.${raw}`);
  if (!safeEq(sigH, want)) return J({ error: "bad_signature" }, 403);

  let b: Record<string, unknown>;
  try { b = JSON.parse(raw); } catch { return J({ error: "bad_request", reason: "json" }, 400); }
  const amount = Number(b.amount);
  if (!Number.isFinite(amount) || amount <= 0) return J({ error: "bad_request", reason: "amount" }, 400);
  const depositor = String(b.depositorName || "").slice(0, 40).trim();
  const paidAtIn = String(b.paidAt || "");
  const paidAt = Number.isFinite(Date.parse(paidAtIn)) ? new Date(paidAtIn).toISOString() : new Date().toISOString();
  const kv = e.SABEOM_KV!;

  let id = String(b.orderId || "").trim().toUpperCase();
  let code4 = String(b.code4 || "").trim();
  if (!id && !code4) { const m = /(\d{4})\s*$/.exec(depositor); if (m) code4 = m[1]; }
  if (!id && /^\d{4}$/.test(code4)) id = (await kv.get(`o4:${code4}`)) || "";
  if (!id) return J({ error: "not_found" }, 404);
  const o: Order | null = await getOrder(e, id);
  if (!o || (code4 && o.code4 !== code4)) return J({ error: "not_found" }, 404);

  if (o.status === "paid") return J({ ok: true, already: true, status: "paid", orderId: o.id });
  o.paidAmount = amount;
  o.depositor = depositor;
  o.paidAt = paidAt;
  if (o.status === "cancelled") {
    o.status = "review"; o.reviewReason = "취소된 주문에 입금";
    await saveOrder(e, o);
    return J({ ok: false, status: "review", reason: "cancelled_order", orderId: o.id }, 409);
  }
  if (amount !== o.amount) {
    o.status = "review"; o.reviewReason = `금액 불일치(주문 ${o.amount} / 입금 ${amount})`;
    await saveOrder(e, o);
    return J({ ok: false, status: "review", reason: "amount_mismatch", orderId: o.id, expected: o.amount }, 409);
  }
  o.status = "paid"; o.approvedBy = "auto"; o.reviewReason = undefined;
  await saveOrder(e, o);
  return J({ ok: true, status: "paid", orderId: o.id, order: { qty: publicOrder(o).qty, amount: o.amount } });
}

export async function GET() { return J({ error: "method_not_allowed" }, 405); }
