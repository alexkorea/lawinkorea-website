// LAW-PAY-1201 — 이용권(선결제) 브라우저 쪽. 이 기기에는 주문번호와 확인 4자리만 둔다(rp.pay.v1).
//  확인 4자리 = 전화번호 뒷4자리, 전화번호 없이 주문했으면 입금자명 뒤 숫자 4자리(LAW-PAY-1202 보스 9073 2).
//  다른 기기에서는 주문번호 + 확인 4자리로 불러온다. 7일 자동 삭제 대상(신청인 입력)과 따로 둔다 — 산 이용권이 지워지지 않게.
export type PayRef = { id: string; p4: string };
export type PubOrder = { orderId: string; code4: string; name: string; stmt: number; pet: number; qty: number; amount: number; status: "pending" | "paid" | "review" | "cancelled"; hasPhone?: boolean; createdAt: string; paidAt: string | null; stmtUsed: boolean; petIssued: number; petDl: number };
export type PayCfg = { available: boolean; price: number; bank: { name: string; account: string; holder: string }; keepYears: number; pendingDays: number; maxPet: number };

const K = "rp.pay.v1";
export const PRICE_FALLBACK = 11000;
export function loadPayRefs(): PayRef[] {
  try { const v = JSON.parse(localStorage.getItem(K) || "[]"); return Array.isArray(v) ? v.filter((x) => x && typeof x.id === "string" && /^\d{4}$/.test(x.p4)) : []; } catch { return []; }
}
export function savePayRefs(v: PayRef[]) {
  try { if (v.length) localStorage.setItem(K, JSON.stringify(v)); else localStorage.removeItem(K); } catch { /* */ }
}
export const payHeader = (r: { id?: string; orderId?: string; p4: string }) => `${r.id || r.orderId}.${r.p4}`;

export async function payApi<T>(op: string, body: Record<string, unknown> = {}): Promise<T> {
  const r = await fetch("/api/review-prep/pay", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op, ...body }), cache: "no-store", referrerPolicy: "no-referrer" });
  const j = await r.json().catch(() => ({ error: "bad_response" }));
  if (!r.ok) throw Object.assign(new Error(j.error || String(r.status)), { code: j.error || String(r.status), status: r.status, data: j });
  return j as T;
}

export type PayOrder = PubOrder & { p4: string };
/** LAW-PAY-1202(보스 9073·9074): 반성문 또는 탄원서를 결제(입금 확인)했으면 필요서류 목록이 한 묶음으로 열린다 */
export const hasBundle = (s: { stmt: PayOrder | null; petTotal: number }) => !!s.stmt || s.petTotal > 0;
export type PaySummary = {
  /** 반성문 이용권이 있는 결제 완료 주문 */ stmt: PayOrder | null;
  petTotal: number; petUsed: number; petLeft: number;
  /** 남은 탄원서 부수가 있는 결제 완료 주문(링크 발급에 씀) */ petOrder: PayOrder | null;
  waiting: PayOrder[];
};
export function summarize(list: PayOrder[]): PaySummary {
  const paid = list.filter((o) => o.status === "paid");
  const stmt = paid.find((o) => o.stmt >= 1) || null;
  const petTotal = paid.reduce((n, o) => n + o.pet, 0);
  const petUsed = paid.reduce((n, o) => n + Math.min(o.pet, o.petIssued), 0);
  return { stmt, petTotal, petUsed, petLeft: petTotal - petUsed, petOrder: paid.find((o) => o.petIssued < o.pet) || null, waiting: list.filter((o) => o.status === "pending" || o.status === "review") };
}
export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
