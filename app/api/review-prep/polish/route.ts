// LAW-AI-1201 — 반성문·탄원서 AI 문장 작성 API.
//  · 브라우저가 이름·연락처를 자리표시자로 바꾼 '절별 입력 사실'만 보낸다. 서버는 본문을 저장·로그하지 않는다.
//  · 가드(ai-core guardOutput)를 서버에서 돌려 어긋난 문장을 기본 서식 문장으로 바꾸고 '확인 필요' 표시를 붙여 돌려준다.
//  · 무료 할당 보호: 하루 호출 수·추정 뉴런 상한(KV 카운터, 숫자만 저장). 넘으면 429 → 화면은 기본 서식 유지.
//  · SABEOM_ENABLED=1 이고 공급자(Workers AI 바인딩 또는 ANTHROPIC_API_KEY)가 있는 환경(현재 Pages preview)에서만 동작, 그 밖에는 503.
import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { buildPrompt, parseOutput, guardOutput, findRepeats, dropRepeats, copiedFromExamples, type PolishRequest, type PolishResult, SRC_KO, srcKoRule, crossCheckSrc, buildTranslatePrompt, parseNumbered, guardTranslation, type TrRequest, type TrPara, type PolishKind } from "../../../lib/review-prep/ai-core";
import { isForeign, NEEDS_TRANSLATION } from "../../../lib/review-prep/doc-model";
import { invitee, orderAuth } from "../../../lib/review-prep/server";
import { pickProvider, workersAi, neuronsFor, usdFor, WORKERS_MODELS, type ProviderEnv, type TextProvider, type GenOut } from "../../../lib/review-prep/ai-providers";

export const dynamic = "force-dynamic";

type KV = { get(k: string): Promise<string | null>; put(k: string, v: string, o?: { expirationTtl?: number }): Promise<void> };
type Env = ProviderEnv & { SABEOM_ENABLED?: string; SABEOM_KV?: KV; AI_DAILY_CALLS?: string; AI_DAILY_NEURONS?: string; CLAUDE_DAILY_CALLS?: string; CLAUDE_MONTHLY_USD?: string };

const MAX_BODY = 48 * 1024;
// LAW-I18N-1201: 화면 언어(입력 언어) — 번역·외국어 입력 대조에 쓴다
const LANG_EN: Record<string, string> = { en: "English", zh: "Simplified Chinese", ja: "Japanese", vi: "Vietnamese" };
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
    lang: typeof (r as { lang?: string }).lang === "string" && LANG_EN[(r as { lang: string }).lang] ? (r as { lang: string }).lang : undefined,
  } as PolishRequest & { lang?: string };
}
/** 번역 요청: {op:"translate", kind, dir, lang, paras:[{id,text}]} — 문단 40개·각 2,000자까지 */
function validateTr(b: unknown): TrRequest | null {
  const r = b as { kind?: string; dir?: string; lang?: string; paras?: { id?: unknown; text?: unknown }[] };
  if (!r || (r.kind !== "statement" && r.kind !== "petition")) return null;
  if (r.dir !== "ko2x" && r.dir !== "x2ko") return null;
  if (!r.lang || !LANG_EN[r.lang]) return null;
  if (!Array.isArray(r.paras) || !r.paras.length || r.paras.length > 40) return null;
  const paras: { id: string; text: string }[] = [];
  for (const p of r.paras) {
    if (typeof p?.id !== "string" || p.id.length > 40 || typeof p.text !== "string" || !p.text.trim() || p.text.length > 2000) return null;
    paras.push({ id: p.id, text: p.text });
  }
  return { kind: r.kind as PolishKind, dir: r.dir, lang: r.lang, langName: LANG_EN[r.lang], paras };
}

const RESULT_ERR = (e: unknown) => (e instanceof Error ? e.message : "x");
async function readJ<T>(kv: KV | undefined, k: string, d: T): Promise<T> {
  if (!kv) return d;
  try { return { ...d, ...JSON.parse((await kv.get(k)) || "{}") }; } catch { return d; }
}

export async function POST(req: Request) {
  const t0 = Date.now();
  const e = env();
  if (!e) return J({ error: "disabled" }, 503);
  const primary = pickProvider(e);
  const free = e.AI ? workersAi(e) : null;
  if (!primary && !free) return J({ error: "disabled" }, 503);
  // 같은 사이트 화면에서만
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== new URL(req.url).host) return J({ error: "forbidden" }, 403);
  const raw = await req.text();
  if (raw.length > MAX_BODY) return J({ error: "too_large" }, 413);
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return J({ error: "bad_request" }, 400); }
  const isTr = (body as { op?: string }).op === "translate";
  const tr = isTr ? validateTr(body) : null;
  const pr0 = isTr ? null : validate(body);
  if (isTr ? !tr : !pr0) return J({ error: "bad_request" }, 400);
  const kind: PolishKind = tr ? tr.kind : pr0!.kind;
  // 번역은 다시 쓰기·예시 검사가 없다 — 아래 공통 부분(인증·한도·공급자)은 그대로 쓰고, 끝에서 갈라진다
  const pr: PolishRequest & { lang?: string } = pr0 || { kind, mode: "normal", context: [], sections: [{ id: "tr", title: "tr", facts: [] }] };
  // LAW-PAY-1201(보스 8786): AI 호출은 결제 후만(API 비용 보호).
  //  반성문 = 승인된 주문(반성문 1부 이상) x-rp-pay: <주문번호>.<전화 뒷4자리>, 탄원서 = 결제로 발급된 탄원 링크 x-rp-token.
  {
    const ke = e as unknown as Parameters<typeof orderAuth>[0];
    let ok = false;
    if (ke.SABEOM_KV && ke.SABEOM_SECRET) {
      if (kind === "statement") { const o = await orderAuth(ke, req.headers.get("x-rp-pay") || ""); ok = !!o && o.status === "paid" && o.stmt >= 1; }
      else { const me = await invitee(ke, req); ok = !!me && !!me.inv.o; }
    }
    if (!ok) return J({ error: "pay_required" }, 402);
  }
  const qa = (body as { qa?: boolean }).qa === true;
  // QA(전·후 비교) 전용: 무료 공급자로 강제. 유료 쪽으로 강제하는 값은 받지 않는다.
  const forceFree = qa && (body as { provider?: string }).provider === "workers-ai";

  // ── 한도(UTC 날짜) ──
  //  · Claude: 하루 호출 수(기본 60) + 월 비용(기본 USD 20, 실제 토큰×요금으로 누적). 넘으면 무료 Workers AI 로 자동 전환.
  //  · Workers AI: 기존 하루 40회·3,000뉴런(무료 할당 보호). 이것도 넘으면 429.
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const mon = day.slice(0, 7);
  const qk = `ai:q:${day}`, ck = `ai:c:${day}`, mk = `ai:cm:${mon}`;
  const maxCalls = Number(e.AI_DAILY_CALLS || 40);
  const maxNeurons = Number(e.AI_DAILY_NEURONS || 3000);
  const cMaxCalls = Number(e.CLAUDE_DAILY_CALLS || 60);
  const cMaxUsd = Number(e.CLAUDE_MONTHLY_USD || 20);
  const KVS = e.SABEOM_KV;
  const q = await readJ(KVS, qk, { calls: 0, neurons: 0 });
  const cq = await readJ(KVS, ck, { calls: 0, usd: 0 });
  const mq = await readJ(KVS, mk, { usd: 0 });
  const EST_USD = 0.08; // 1건 최대 추정(다시 쓰기 포함) — 한도 직전 초과 방지
  const claudeOk = () => cq.calls < cMaxCalls && mq.usd + EST_USD <= cMaxUsd;
  const claudeRetryOk = () => mq.usd + EST_USD / 2 <= cMaxUsd;
  const freeOk = () => q.calls < maxCalls && q.neurons < maxNeurons;
  let fallback: "limit" | "error" | undefined;
  let prov: TextProvider | null = null;
  if (primary && primary.name === "anthropic" && !forceFree) {
    if (claudeOk()) prov = primary; else fallback = "limit";
  } else prov = primary && primary.name !== "anthropic" ? primary : free;
  if (!prov) {
    if (!free || !freeOk()) return J({ error: "quota", fallback }, 429);
    prov = free;
  }
  if (prov.name === "workers-ai" && !freeOk()) return J({ error: "quota", fallback }, 429);

  const req2: PolishRequest = pr.only ? { ...pr, sections: pr.sections.filter((s) => s.id === pr.only) } : pr;
  // 외국어 입력(보스 8758 3): 입력 사실을 줄마다 한국어로 옮긴 [src_ko] 를 먼저 쓰게 하고, 원문 숫자와 대조해 가드 말뭉치에 더한다
  const foreign = !tr && pr.srcLang === "other" && !!pr.lang;
  const P = tr ? buildTranslatePrompt(tr) : buildPrompt(req2);
  const system = foreign ? `${P.system}\n${srcKoRule(LANG_EN[pr.lang!])}` : P.system;
  const user = P.user;
  const corpus = [...req2.context, ...req2.sections.flatMap((s) => s.facts)].join("\n");
  const usage = { input: 0, output: 0, neurons: 0, usd: 0, calls: 0 };
  // '하루 60건'은 문서(요청) 기준 — 반복 고쳐 쓰기로 한 번 더 부른 것은 건수에 더하지 않고 비용에만 더한다
  let claudeCounted = false;
  const count = async (p: TextProvider, o?: GenOut) => {
    usage.calls++;
    if (p.name === "anthropic") {
      const usd = usdFor(o?.model || p.defaultModel, o?.usage);
      usage.usd += usd;
      if (!claudeCounted) { cq.calls++; claudeCounted = true; }
      cq.usd += usd; mq.usd += usd;
      await KVS?.put(ck, JSON.stringify(cq), { expirationTtl: 3 * 86400 }).catch(() => {});
      await KVS?.put(mk, JSON.stringify(mq), { expirationTtl: 40 * 86400 }).catch(() => {});
    } else {
      const n = o ? neuronsFor(o.model, o.usage) : 0;
      usage.neurons += n;
      q.calls++; q.neurons += n;
      await KVS?.put(qk, JSON.stringify(q), { expirationTtl: 3 * 86400 }).catch(() => {});
    }
    if (o?.usage) { usage.input += o.usage.input; usage.output += o.usage.output; }
  };
  const call = async (p: TextProvider, u: string, ms: number) => {
    try {
      const o = await Promise.race([
        p.generate({ system, user: u, maxTokens: tr ? Math.min(4000, 400 + tr.paras.reduce((n, x) => n + x.text.length, 0) * 3) : pr.only ? 900 : foreign ? 3400 : 2600, temperature: pr.variant ? 0.7 : 0.3, model: p.name === "workers-ai" ? pr.model : undefined }),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms)),
      ]);
      await count(p, o);
      return o;
    } catch (err) { await count(p); throw err; }
  };

  let out: GenOut | undefined;
  let errCode = "";
  try { out = await call(prov, user, prov.name === "anthropic" ? 45_000 : 55_000); }
  catch (err) { errCode = RESULT_ERR(err); }
  // Claude 실패(시간 초과·거절·오류) → 무료 Workers AI 로 한 번 더
  if (!out && prov.name === "anthropic" && free && freeOk() && Date.now() - t0 < 50_000) {
    fallback = "error"; prov = free;
    try { out = await call(free, user, Math.max(10_000, 62_000 - (Date.now() - t0))); } catch (err) { errCode = RESULT_ERR(err); }
  }
  if (!out) return J({ error: "ai_failed", fallback, detail: qa ? errCode : undefined }, 502);

  if (tr) {
    // 문단 수 고정: 번호마다 하나. 빠진 번호는 원문 그대로 + '번역 안 됨' 표시(화면에서 다시 시도)
    const got = parseNumbered(out.text, tr.paras.length);
    const paras: TrPara[] = tr.paras.map((p, i) => {
      const txt = got[i];
      if (!txt) return { id: p.id, text: "", check: ["번역 안 됨"] };
      const why = guardTranslation(p.text, txt, tr.dir);
      return why.length ? { id: p.id, text: txt, check: why } : { id: p.id, text: txt };
    });
    const usageOut = { input: usage.input, output: usage.output, neurons: usage.neurons, usd: Math.round(usage.usd * 1e6) / 1e6, calls: usage.calls };
    return J({ paras, provider: prov.name, model: out.model, fallback, usage: usageOut, missing: got.filter((x) => !x).length, ...(qa ? { raw: out.text, ms: Date.now() - t0 } : {}) });
  }

  const clean = (t: string) => {
    // LAW-I18N-1201: 외국어 입력의 천 단위 점(7.000.000)을 한국어 문서 표기(7,000,000)로
    let text = t.replace(/[\u200b-\u200d\ufeff]/g, "").replace(/(?<![\d.])(\d{1,3})((?:\.\d{3})+)(?![\d.])/g, (_m, a: string, b: string) => a + b.replace(/\./g, ",")).replace(/\{\s*신청인\s*\}/g, "{신청인}").replace(/\{\s*탄원인\s*\}/g, "{탄원인}");
    // 반성문은 본인 1인칭 — 모델이 {신청인}을 주어로 쓰면 '저'로 바꾼다
    if (pr.kind === "statement") text = text.replace(/\{신청인\}(은|는)/g, "저는").replace(/\{신청인\}(이|가)/g, "제가").replace(/\{신청인\}의/g, "저의").replace(/\{신청인\}(을|를)/g, "저를").replace(/\{신청인\}에게/g, "저에게").replace(/\{신청인\}/g, "저");
    return parseOutput(text, [...(foreign ? [SRC_KO] : []), ...req2.sections.map((s) => s.id)]);
  };
  // [src_ko] 떼어 내기 — 원문 숫자와 대조해 통과한 줄만 가드 말뭉치에
  let srcKo: string[] = [], srcDropped: string[] = [];
  const takeSrc = (sec: Record<string, string[]>) => {
    if (!foreign) return sec;
    const lines = (sec[SRC_KO] || []).flatMap((x) => x.split(/\n+/)).map((x) => x.replace(/^\s*[-•]\s*/, "").trim()).filter(Boolean);
    const cc = crossCheckSrc(lines, corpus);
    srcKo = cc.ok; srcDropped = cc.dropped;
    const { [SRC_KO]: _drop, ...rest } = sec; void _drop;
    return rest;
  };
  let parsed = takeSrc(clean(out.text));
  if (!Object.keys(parsed).length) return J({ error: "ai_empty", fallback }, 502);
  // 반복 표현 검사(보스 8709): 같은 표현·문장 틀이 2번 이상이면 그 표현을 알려 주고 한 번 다시 쓴다(시간 여유가 있을 때만)
  let reps = findRepeats(Object.values(parsed).flat(), corpus);
  let copied = copiedFromExamples(Object.values(parsed).flat(), corpus);
  const firstReps = reps.slice();
  const firstCopied = copied.slice();
  const raws = [out.text];
  if ((reps.length || copied.length) && Date.now() - t0 < (prov.name === "anthropic" ? 30_000 : 25_000) && (prov.name === "anthropic" ? claudeRetryOk() : freeOk())) {
    const fix = `${user}\n\n[고쳐 쓰기 요청]\n${reps.length ? `앞서 쓴 글에서 다음 표현이 문서 안에 두 번 이상 나왔습니다: ${reps.map((r) => `'${r}'`).join(", ")}\n이 표현들은 한 번만 쓰거나 다른 말로 바꾸세요. 다른 문장 틀도 되풀이하지 마세요.\n` : ""}${copied.length ? `다음 문장은 예시 문장을 거의 그대로 옮겼습니다: ${copied.map((r) => `'${r}…'`).join(", ")}\n예시를 베끼지 말고 이 문서의 입력에 맞게 새로 쓰세요.\n` : ""}같은 사실은 그대로 두고 모든 절을 처음부터 다시 쓰세요.`;
    try {
      const o2 = await call(prov, fix, Math.max(10_000, 60_000 - (Date.now() - t0)));
      const p2 = takeSrc(clean(o2.text));
      if (Object.keys(p2).length >= Object.keys(parsed).length) {
        const r2 = findRepeats(Object.values(p2).flat(), corpus);
        const c2 = copiedFromExamples(Object.values(p2).flat(), corpus);
        if (r2.length + c2.length <= reps.length + copied.length) { parsed = p2; reps = r2; copied = c2; out = o2; raws.push(o2.text); }
      }
    } catch { /* 첫 결과로 계속 */ }
  }
  const dr = dropRepeats(parsed, reps);
  parsed = dr.sections;
  const g0 = guardOutput(foreign ? { ...req2, context: [...req2.context, ...srcKo.map((x) => `[입력 사실 한국어 옮김] ${x}`)] } : req2, parsed);
  // 외국어 입력: 가드가 기본 문장(입력 원문)으로 바꾼 곳이 한국어가 아니면 〔번역 필요〕 표시(제출본에 외국어 문장이 그대로 들어가지 않게)
  const g = foreign ? { ...g0, sections: Object.fromEntries(Object.entries(g0.sections).map(([k, ps]) => [k, ps.map((p) => (p.base && isForeign(p.text) && !p.text.startsWith(NEEDS_TRANSLATION) ? { ...p, text: `${NEEDS_TRANSLATION} ${p.text}` } : p))])) } : g0;
  const res: PolishResult = {
    sections: g.sections, flagged: g.flagged, provider: prov.name, model: out.model, fallback,
    usage: { input: usage.input, output: usage.output, neurons: usage.neurons, usd: Math.round(usage.usd * 1e6) / 1e6, calls: usage.calls },
    repeats: { first: firstReps.length, after: reps.length, dropped: dr.dropped, copiedFirst: firstCopied.length, copiedAfter: copied.length },
    // 원문 언어 대조 요약 — 2차(다국어 화면)에서 채운다. 지금은 자리만.
    crossCheck: foreign ? `입력 사실 한국어 옮김 ${srcKo.length}줄 대조 통과${srcDropped.length ? ` · 원문에 없는 숫자로 뺀 줄 ${srcDropped.length}` : ""}` : undefined,
  };
  // QA(모델 비교·보고서)용: 요청한 브라우저에만 가드 전 원문을 함께 돌려준다(저장 안 함)
  return J(qa ? { ...res, raw: raws[raws.length - 1], raws, firstRepeats: firstReps, firstCopied, ms: Date.now() - t0 } : res);
}

export async function GET() { return J({ error: "method" }, 405); }
