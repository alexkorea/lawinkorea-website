// 탄원 링크 API 호출(신청인·탄원인 공용). 토큰은 헤더로만 보낸다(URL·로그에 남지 않게).
export type ApiErr = { error: string };
export async function rp<T>(op: string, body: Record<string, unknown> = {}, auth: { owner?: string; token?: string; pay?: string } = {}): Promise<T> {
  const h: Record<string, string> = { "content-type": "application/json" };
  if (auth.owner) h["x-rp-owner"] = auth.owner;
  if (auth.token) h["x-rp-token"] = auth.token;
  if (auth.pay) h["x-rp-pay"] = auth.pay;
  const r = await fetch("/api/review-prep", { method: "POST", headers: h, body: JSON.stringify({ op, ...body }), cache: "no-store", referrerPolicy: "no-referrer" });
  const j = await r.json().catch(() => ({ error: "bad_response" }));
  if (!r.ok) throw Object.assign(new Error(j.error || String(r.status)), { code: j.error || String(r.status), status: r.status });
  return j as T;
}
export const ROLE_LABEL: Record<string, string> = { parent: "부모", spouse: "배우자", family: "성인 자녀·그 밖의 가족", coworker: "직장동료", employer: "고용주·인사담당자", friend: "친구·지인" };
export const STATUS_KO: Record<string, string> = { issued: "링크 보냄(작성 전)", draft: "작성 중", shared: "작성자가 확인·공유함", revoked: "폐기됨", withdrawn: "작성자가 답변을 지움" };
