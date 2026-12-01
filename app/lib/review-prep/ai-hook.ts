// LAW-AI-1201 — 반성문·탄원서 AI 문장 작성(브라우저 쪽). 1차 공급자: Cloudflare Workers AI(서버 /api/review-prep/polish).
//  흐름: 기본 서식 문서(compose.ts) → 절별 '입력 사실' 추출(고정 문단은 그대로 둠) → 이름·연락처 자리표시자로 가림 → API
//        → 서버 가드가 어긋난 문장을 기본 문장으로 바꾸고 '확인 필요' 표시 → 자리표시자에 이름을 다시 채워 문서에 끼움.
//  실패·한도 초과·꺼짐이면 throw → 화면은 기본 서식을 그대로 쓴다(입력 유지).
import type { Block, Doc } from "./doc-model";
import { NEEDS_TRANSLATION, isForeign } from "./doc-model";
import { STAY_CLOSING } from "./compose";
import { t, N_, getLang } from "./i18n";
import { maskPII, fillPII, type PolishKind, type PolishRequest, type PolishResult, type TrDir, type TrPara } from "./ai-core";

export const AI_POLISH_ENABLED = true;

const SEC_IDS: Record<string, string> = {
  "확인한 사건 경과": "events",
  "피해·위험에 대한 인식": "harm",
  "피해 회복·시정을 위해 한 일": "recovery",
  "실제로 시행한 재발방지 조치": "prevention",
  "재발방지를 위한 다짐": "prevention",
  "앞으로의 계획": "plan",
  "체류 유지 요청": "stay",
  "1. 신청인과의 관계": "rel",
  "2. 제가 직접 확인한 사실": "facts",
  "3. 신청인이 출국하면 생기는 영향": "impact",
  "4. 출입국에 드리는 부탁": "request",
};

/** AI 가 손대지 않는 문단 — 작성 방식 안내·판결 사실·다투는 사실·전해 들은 사실
 *  (LAW-FILL-1201: 입력이 없어 채운 일반 문장(filled)은 AI 에 보내고, 그 절 AI 문장에도 filled 표시를 잇는다) */
function isLocked(b: Extract<Block, { t: "p" }>): boolean {
  const tx = b.text;
  return (
    tx.startsWith("이 사건은 현재") ||
    tx.startsWith("아래에는 제가 직접 확인한 사실만") ||
    tx.startsWith("판결(처분)서에는") ||
    tx.startsWith("판결(처분)서에서 인정된 사실") ||
    tx === "제가 직접 확인한 사실은 다음과 같습니다." ||
    (b.id || "").startsWith("jf") ||
    tx.startsWith("다음 부분은 제 기억과 달라") ||
    tx.startsWith("아래는 제가 직접 보지 못하고 전해 들은") ||
    tx.endsWith("(전해 들음)")
  );
}

export type Layout = { sections: { id: string; title: string; free: number[]; filled?: boolean }[] };
export type Names = { applicant?: string; writer?: string; aliases?: string[]; secrets?: string[] };

export function buildRequest(doc: Doc, o: { kind: PolishKind; mode: PolishRequest["mode"]; role?: string; context: string[]; names: Names }): { req: PolishRequest; layout: Layout } | null {
  const layout: Layout = { sections: [] };
  let cur: Layout["sections"][number] | null = null;
  doc.blocks.forEach((b, i) => {
    if (b.t === "h") { cur = SEC_IDS[b.text] ? { id: SEC_IDS[b.text], title: b.text, free: [] } : null; if (cur) layout.sections.push(cur); return; }
    if (b.t === "p" && cur && !isLocked(b)) cur.free.push(i);
  });
  layout.sections = layout.sections.filter((s) => s.free.length);
  // 절의 AI 대상 문단이 모두 '채운 일반 문장'(+ 체류 절 고정 맺음말)이면 AI 문장도 일반 문장으로 표시
  for (const s of layout.sections) {
    const bs = s.free.map((i) => doc.blocks[i] as { text: string; filled?: boolean });
    s.filled = bs.some((b) => b.filled) && bs.every((b) => b.filled || b.text === STAY_CLOSING);
  }
  if (!layout.sections.length) return null;
  let foreign = false;
  const sections = layout.sections.map((s) => ({
    id: s.id, title: s.title,
    facts: s.free.map((i) => {
      let tx = (doc.blocks[i] as { text: string }).text.replace(NEEDS_TRANSLATION, "").trim();
      if (isForeign(tx)) foreign = true;
      tx = tx.replace(/^·\s*/, "");
      return maskPII(tx, o.names);
    }),
  }));
  return { req: { kind: o.kind, mode: o.mode, role: o.role, context: o.context.map((c) => maskPII(c, o.names)), sections, srcLang: foreign ? "other" : "ko", ...(foreign && getLang() !== "ko" ? { lang: getLang() } : {}) }, layout };
}

/** 같은 입력이면 같은 값 — 입력이 바뀌었는지(이전 AI 문장을 써도 되는지) 판단 */
export function reqSig(r: PolishRequest): string {
  const s = JSON.stringify([r.kind, r.mode, r.role, r.context, r.sections, r.lang || ""]);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + ":" + s.length;
}

export function applyResult(doc: Doc, layout: Layout, res: Pick<PolishResult, "sections">, names: Names): Doc {
  const replace = new Map<number, Block[]>();
  const drop = new Set<number>();
  for (const s of layout.sections) {
    const paras = res.sections[s.id];
    if (!paras || !paras.length) continue;
    replace.set(s.free[0], paras.map((p) => ({ t: "p" as const, text: fillPII(p.text, names), ai: !p.base, check: p.check && p.check.length ? p.check : undefined, filled: s.filled || undefined })));
    s.free.slice(1).forEach((i) => drop.add(i));
  }
  const blocks: Block[] = [];
  doc.blocks.forEach((b, i) => { if (replace.has(i)) blocks.push(...replace.get(i)!); else if (!drop.has(i)) blocks.push(b); });
  return { ...doc, blocks };
}

// LAW-PAY-1201: AI 는 결제 후만 — 화면이 인증 헤더를 넣는다(반성문 x-rp-pay, 탄원인 x-rp-token)
let authHeaders: Record<string, string> = {};
export const setPolishAuth = (h: Record<string, string>) => { authHeaders = h; };

export class PolishError extends Error { constructor(public code: string) { super(code); } }

export async function requestPolish(req: PolishRequest, opts: { simulateFail?: boolean; only?: string; variant?: number; model?: string } = {}): Promise<PolishResult> {
  if (opts.simulateFail) throw new PolishError("simulated");
  if (!AI_POLISH_ENABLED) throw new PolishError("disabled");
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 70_000);
  try {
    const r = await fetch("/api/review-prep/polish", {
      method: "POST", headers: { "content-type": "application/json", ...authHeaders }, cache: "no-store", referrerPolicy: "no-referrer", signal: ctl.signal,
      body: JSON.stringify({ ...req, only: opts.only, variant: opts.variant, model: opts.model }),
    });
    const j = await r.json().catch(() => ({ error: "bad_response" }));
    if (!r.ok || !j.sections) throw new PolishError(j.error || String(r.status));
    return j as PolishResult;
  } catch (e) {
    throw e instanceof PolishError ? e : new PolishError("network");
  } finally { clearTimeout(timer); }
}

export const POLISH_ERR_KO: Record<string, string> = {
  quota: N_("오늘 AI 문장 작성 한도를 넘었습니다."),
  pay_required: N_("AI 작성본은 이용권 결제 후 쓸 수 있습니다."),
  disabled: N_("지금은 AI 문장 작성을 쓸 수 없습니다."),
  simulated: N_("문장 정리를 하지 못했습니다(시험용 실패)."),
};
export const polishFailText = (code: string) =>
  t("{err} 입력한 내용으로 기본 서식을 채웠습니다. 작성한 내용은 그대로 남아 있습니다.", { err: POLISH_ERR_KO[code] ? t(POLISH_ERR_KO[code]) : t("문장 정리를 하지 못했습니다.") });

// ── LAW-I18N-1201 문단 번역(한국어 제출본 ↔ 사용자 언어 확인본) ──
export type TrUsage = { input: number; output: number; usd: number; calls: number };
export type TrResult = { paras: TrPara[]; provider: string; model: string; fallback?: string; usage?: TrUsage; missing?: number };
export async function requestTranslate(body: { kind: PolishKind; dir: TrDir; lang: string; paras: { id: string; text: string }[] }): Promise<TrResult> {
  if (!AI_POLISH_ENABLED) throw new PolishError("disabled");
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 70_000);
  try {
    const r = await fetch("/api/review-prep/polish", {
      method: "POST", headers: { "content-type": "application/json", ...authHeaders }, cache: "no-store", referrerPolicy: "no-referrer", signal: ctl.signal,
      body: JSON.stringify({ op: "translate", ...body }),
    });
    const j = await r.json().catch(() => ({ error: "bad_response" }));
    if (!r.ok || !Array.isArray(j.paras)) throw new PolishError(j.error || String(r.status));
    return j as TrResult;
  } catch (e) {
    throw e instanceof PolishError ? e : new PolishError("network");
  } finally { clearTimeout(timer); }
}
