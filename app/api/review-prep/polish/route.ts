// LAW-AI-1201 — 반성문·탄원서 AI 문장 작성 API.
//  · 브라우저가 이름·연락처를 자리표시자로 바꾼 '절별 입력 사실'만 보낸다. 서버는 본문을 저장·로그하지 않는다.
//  · 가드(ai-core guardOutput)를 서버에서 돌려 어긋난 문장을 기본 서식 문장으로 바꾸고 '확인 필요' 표시를 붙여 돌려준다.
//  · 무료 할당 보호: 하루 호출 수·추정 뉴런 상한(KV 카운터, 숫자만 저장). 넘으면 429 → 화면은 기본 서식 유지.
//  · SABEOM_ENABLED=1 이고 공급자(Workers AI 바인딩 또는 ANTHROPIC_API_KEY)가 있는 환경(현재 Pages preview)에서만 동작, 그 밖에는 503.
import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { buildPrompt, parseOutput, guardOutput, type PolishRequest, type PolishResult } from "../../../lib/review-prep/ai-core";
import { pickProvider, neuronsFor, WORKERS_MODELS, type ProviderEnv } from "../../../lib/review-prep/ai-providers";

export const dynamic = "force-dynamic";

type KV = { get(k: string): Promise<string | null>; put(k: string, v: string, o?: { expirationTtl?: number }): Promise<void> };
type Env = ProviderEnv & { SABEOM_ENABLED?: string; SABEOM_KV?: KV; AI_DAILY_CALLS?: string; AI_DAILY_NEURONS?: string };

const MAX_BODY = 24 * 1024;
const J = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });

function env(): Env | null {
  try {
    const e = getCloudflareContext().env as unknown as Env;
    if (e?.SABEOM_ENABLED === "1") return e;
  } catch { /* CF 런타임 밖 */ }
  return null;
}

function validate(b: unknown): PolishRequest | null {
  const r = b as PolishRequest;
  if (!r || (r.kind !== "statement" && r.kind !== "petition")) return null;
  if (!["normal", "facts_only", "review_later"].includes(r.mode)) return null;
  if (!Array.isArray(r.sections) || !r.sections.length || r.sections.length > 8) return null;
  const okStr = (s: unknown, n: number) => typeof s === "string" && s.length <= n;
  for (const s of r.sections) {
    if (!okStr(s.id, 20) || !/^[a-z_]+$/.test(s.id) || !okStr(s.title, 60) || !Array.isArray(s.facts) || s.facts.length > 30) return null;
    if (!s.facts.every((f) => okStr(f, 1200))) return null;
  }
  if (!Array.isArray(r.context) || r.context.length > 20 || !r.context.every((c) => okStr(c, 300))) return null;
  return {
    kind: r.kind, mode: r.mode, role: okStr(r.role, 40) ? r.role : undefined, context: r.context,
    sections: r.sections.map((s) => ({ id: s.id, title: s.title, facts: s.facts.filter((f) => f.trim()) })),
    srcLang: r.srcLang === "other" ? "other" : "ko",
    only: typeof r.only === "string" && r.sections.some((s) => s.id === r.only) ? r.only : undefined,
    variant: Number.isInteger(r.variant) && (r.variant as number) >= 0 && (r.variant as number) < 20 ? r.variant : 0,
    model: typeof r.model === "string" && WORKERS_MODELS[r.model] ? r.model : undefined,
  };
}

export async function POST(req: Request) {
  const e = env();
  if (!e) return J({ error: "disabled" }, 503);
  const provider = pickProvider(e);
  if (!provider) return J({ error: "disabled" }, 503);
  // 같은 사이트 화면에서만
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== new URL(req.url).host) return J({ error: "forbidden" }, 403);
  const raw = await req.text();
  if (raw.length > MAX_BODY) return J({ error: "too_large" }, 413);
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return J({ error: "bad_request" }, 400); }
  const pr = validate(body);
  if (!pr) return J({ error: "bad_request" }, 400);

  // 일일 상한(UTC 날짜 — Workers AI 무료 할당이 00:00 UTC 에 초기화)
  const day = new Date().toISOString().slice(0, 10);
  const qk = `ai:q:${day}`;
  const maxCalls = Number(e.AI_DAILY_CALLS || 40);
  const maxNeurons = Number(e.AI_DAILY_NEURONS || 3000);
  let q = { calls: 0, neurons: 0 };
  if (e.SABEOM_KV) { try { q = { ...q, ...JSON.parse((await e.SABEOM_KV.get(qk)) || "{}") }; } catch { /* */ } }
  if (q.calls >= maxCalls || q.neurons >= maxNeurons) return J({ error: "quota" }, 429);

  const req2: PolishRequest = pr.only ? { ...pr, sections: pr.sections.filter((s) => s.id === pr.only) } : pr;
  const { system, user } = buildPrompt(req2);
  let out;
  try {
    out = await Promise.race([
      provider.generate({ system, user, maxTokens: pr.only ? 900 : 2600, temperature: pr.variant ? 0.7 : 0.3, model: pr.model }),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 55_000)),
    ]);
  } catch {
    if (e.SABEOM_KV) await e.SABEOM_KV.put(qk, JSON.stringify({ calls: q.calls + 1, neurons: q.neurons }), { expirationTtl: 3 * 86400 }).catch(() => {});
    return J({ error: "ai_failed" }, 502);
  }
  const neurons = provider.name === "workers-ai" ? neuronsFor(out.model, out.usage) : 0;
  if (e.SABEOM_KV) await e.SABEOM_KV.put(qk, JSON.stringify({ calls: q.calls + 1, neurons: q.neurons + neurons }), { expirationTtl: 3 * 86400 }).catch(() => {});

  let text = out.text.replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\{\s*신청인\s*\}/g, "{신청인}").replace(/\{\s*탄원인\s*\}/g, "{탄원인}");
  // 반성문은 본인 1인칭 — 모델이 {신청인}을 주어로 쓰면 '저'로 바꾼다
  if (pr.kind === "statement") text = text.replace(/\{신청인\}(은|는)/g, "저는").replace(/\{신청인\}(이|가)/g, "제가").replace(/\{신청인\}의/g, "저의").replace(/\{신청인\}(을|를)/g, "저를").replace(/\{신청인\}에게/g, "저에게").replace(/\{신청인\}/g, "저");
  const parsed = parseOutput(text, req2.sections.map((s) => s.id));
  if (!Object.keys(parsed).length) return J({ error: "ai_empty" }, 502);
  const g = guardOutput(req2, parsed);
  const res: PolishResult = {
    sections: g.sections, flagged: g.flagged, provider: provider.name, model: out.model,
    usage: out.usage ? { ...out.usage, neurons } : undefined,
    // 원문 언어 대조 요약 — 2차(다국어 화면)에서 채운다. 지금은 자리만.
    crossCheck: pr.srcLang === "other" ? "" : undefined,
  };
  // QA(모델 비교·보고서)용: 요청한 브라우저에만 가드 전 원문을 함께 돌려준다(저장 안 함)
  return J((body as { qa?: boolean }).qa === true ? { ...res, raw: out.text } : res);
}

export async function GET() { return J({ error: "method" }, 405); }
