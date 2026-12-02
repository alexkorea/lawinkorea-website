// LAW-PAY-1201 — 사범심사 도구 선결제(계좌이체) API. 보스 msg 8733·8734·8736·8739·8741·8743·8745·8746·8786.
//  · 문서 1부(반성문 1장, 탄원서는 작성자 1명당 1장) PAY_PRICE(기본 11,000원, 부가세 포함). 결제 = 계좌이체만.
//  · 고객: create(부수·입금자명·전화번호(선택, LAW-PAY-1202 보스 9073) → 주문번호·4자리) / status / use_stmt(반성문 완성본 첫 내려받기 기록) / use_pet(탄원서 완성본 내려받기 기록)
//    인증은 주문번호 + 전화번호 뒷4자리(전화번호 없이 주문했으면 입금자명 뒤 숫자 4자리 — 다른 기기에서 불러오기와 같음). 틀린 시도는 주문별로 1시간 20회까지.
//  · 관리: admin_login(ADMIN_PW) → 12시간 서명 토큰 x-rp-admin / admin_list / admin_approve / admin_cancel
//  · 자동 승인: /api/review-prep/pay/confirm (HMAC, 맥2 은행 입금 자동확인용) — 별도 route
//  · KV 에는 주문번호·4자리·전화번호(적은 경우)·입금자명·장수·금액·상태·시각(+이용권 사용 수)만. 문서 내용은 받지도 저장하지도 않는다.
//  · 보관: 결제 완료 5년(PAY_KEEP_YEARS), 미입금 14일(PAY_PENDING_DAYS) 뒤 자동 삭제(KV expiration).
import { rpEnv as env, J, clip, sign, verifyTok, safeEq, sha256, getOrder, saveOrder, orderAuth, publicOrder, phoneDigits, orderKey4, price, type Env, type Order } from "../../../lib/review-prep/server";

export const dynamic = "force-dynamic";

const MAX_BODY = 8 * 1024;
const MAX_PET = 12;
const ALNUM = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const rand = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => ALNUM[x % ALNUM.length]).join("");
const PHONE_RE = /^01[016789]\d{7,8}$/;

function bank(e: Env) {
  return { name: e.PAY_BANK_NAME || "", account: e.PAY_BANK_ACCOUNT || "", holder: e.PAY_BANK_HOLDER || "" };
}

export async function GET() {
  const e = env();
  if (!e) return J({ available: false });
  return J({ available: true, price: price(e), bank: bank(e), keepYears: Number(e.PAY_KEEP_YEARS || 5) || 5, pendingDays: Number(e.PAY_PENDING_DAYS || 14) || 14, maxPet: MAX_PET });
}

async function adminOk(e: Env, req: Request) {
  const t = await verifyTok<{ adm: number; e: number }>(e.SABEOM_SECRET!, req.headers.get("x-rp-admin") || "");
  return !!t && t.adm === 1;
}
const adminView = (o: Order) => ({ ...publicOrder(o), phone: o.phone, approvedBy: o.approvedBy || null, paidAmount: o.paidAmount ?? null, depositor: o.depositor || null, reviewReason: o.reviewReason || null, cancelledAt: o.cancelledAt || null });

export async function POST(req: Request) {
  const e = env();
  if (!e) return J({ error: "unavailable" }, 503);
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(req.url).host) return J({ error: "forbidden" }, 403);
  const txt = await req.text();
  if (txt.length > MAX_BODY) return J({ error: "too_large" }, 413);
  let body: Record<string, unknown>;
  try { body = JSON.parse(txt || "{}"); } catch { return J({ error: "bad_json" }, 400); }
  const kv = e.SABEOM_KV!;
  const op = String(body.op || "");
  const ip = req.headers.get("cf-connecting-ip") || "local";

  if (op === "create") {
    const stmt = Number(body.stmt), pet = Number(body.pet);
    if (![0, 1].includes(stmt) || !Number.isInteger(pet) || pet < 0 || pet > MAX_PET || stmt + pet < 1) return J({ error: "bad_qty" }, 400);
    // LAW-PAY-1202(보스 9073 2): 전화번호는 선택 — 적었을 때만 형식 검사
    const phone = phoneDigits(String(body.phone || ""));
    if (phone && !PHONE_RE.test(phone)) return J({ error: "bad_phone" }, 400);
    const name = clip(body.name, 20).trim().replace(/\s+/g, " ");
    if (!name || /\d/.test(name)) return J({ error: "bad_name" }, 400);
    // 같은 곳에서 한 시간 20건까지(장난 주문 방지)
    const hour = new Date().toISOString().slice(0, 13);
    const rk = `orl:${await sha256(ip)}:${hour}`;
    const n = Number((await kv.get(rk)) || 0);
    if (n >= 20) return J({ error: "too_many" }, 429);
    await kv.put(rk, String(n + 1), { expirationTtl: 3700 });
    let id = "", code4 = "";
    for (let i = 0; i < 12; i++) {
      const c = String(crypto.getRandomValues(new Uint16Array(1))[0] % 10000).padStart(4, "0");
      if (!(await kv.get(`o4:${c}`))) { code4 = c; break; }
    }
    if (!code4) return J({ error: "busy" }, 503);
    for (let i = 0; i < 5; i++) { const x = `RP-${rand(4)}-${rand(4)}`; if (!(await kv.get(`o:${x}`))) { id = x; break; } }
    if (!id) return J({ error: "busy" }, 503);
    const qty = stmt + pet;
    const o: Order = { id, code4, phone: phone ? `${phone.slice(0, 3)}-${phone.slice(3, -4)}-${phone.slice(-4)}` : "", name, stmt, pet, qty, amount: qty * price(e), status: "pending", createdAt: new Date().toISOString(), petIssued: 0, petDl: [] };
    await saveOrder(e, o);
    return J({ order: publicOrder(o), key4: orderKey4(o), bank: bank(e), price: price(e) });
  }

  if (op === "status" || op === "use_stmt" || op === "use_pet") {
    const o = await orderAuth(e, `${clip(body.orderId, 20)}.${clip(body.p4, 4)}`);
    if (!o) return J({ error: "not_found" }, 404);
    if (op === "status") return J({ order: publicOrder(o) });
    if (o.status !== "paid") return J({ error: "not_paid", order: publicOrder(o) }, 402);
    if (op === "use_stmt") {
      if (o.stmt < 1) return J({ error: "no_credit", order: publicOrder(o) }, 402);
      if (!o.stmtDlAt) { o.stmtDlAt = new Date().toISOString(); await saveOrder(e, o); }
      return J({ ok: true, order: publicOrder(o) });
    }
    const inv = clip(body.inviteId, 40);
    if (!inv) return J({ error: "bad_request" }, 400);
    if (!o.petDl.includes(inv)) { o.petDl.push(inv); await saveOrder(e, o); }
    return J({ ok: true, order: publicOrder(o) });
  }

  // ── 관리 화면 ──
  if (op === "admin_login") {
    if (!e.ADMIN_PW) return J({ error: "admin_disabled" }, 503);
    const fk = `alf:${await sha256(ip)}`;
    const fails = Number((await kv.get(fk)) || 0);
    if (fails >= 10) return J({ error: "locked" }, 429);
    const pw = String(body.pw || "");
    if (!safeEq(await sha256(pw), await sha256(e.ADMIN_PW))) { await kv.put(fk, String(fails + 1), { expirationTtl: 900 }); return J({ error: "bad_pw" }, 403); }
    return J({ token: await sign(e.SABEOM_SECRET!, { adm: 1, e: Date.now() + 12 * 3600e3 }) });
  }
  if (op.startsWith("admin_")) {
    if (!(await adminOk(e, req))) return J({ error: "not_admin" }, 403);
    if (op === "admin_list") {
      const out: ReturnType<typeof adminView>[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < 5; page++) {
        const r = await kv.list({ prefix: "o:", cursor, limit: 1000 });
        for (const k of r.keys) { const o = await getOrder(e, k.name.slice(2)); if (o) out.push(adminView(o)); if (out.length >= 300) break; }
        if (r.list_complete || out.length >= 300 || !r.cursor) break;
        cursor = r.cursor;
      }
      out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return J({ orders: out });
    }
    const o = await getOrder(e, clip(body.orderId, 20));
    if (!o) return J({ error: "not_found" }, 404);
    if (op === "admin_approve") {
      if (o.status === "paid") return J({ ok: true, already: true, order: adminView(o) });
      o.status = "paid"; o.paidAt = new Date().toISOString(); o.approvedBy = "admin"; o.cancelledAt = undefined;
      await saveOrder(e, o);
      return J({ ok: true, order: adminView(o) });
    }
    if (op === "admin_cancel") {
      if (o.status === "paid" && (o.stmtDlAt || o.petDl.length)) return J({ error: "used", order: adminView(o) }, 409);
      o.status = "cancelled"; o.cancelledAt = new Date().toISOString();
      await saveOrder(e, o);
      return J({ ok: true, order: adminView(o) });
    }
    return J({ error: "bad_op" }, 400);
  }
  return J({ error: "bad_op" }, 400);
}
