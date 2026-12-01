// LAW-AI-1201 — 문장 작성 공급자(서버 전용). 공급자를 바꿔도 route·가드·화면은 그대로다.
//  · workers-ai (기본): Cloudflare Workers AI 바인딩 env.AI — 계정 무료 할당(하루 10,000 뉴런) 안에서만 쓰도록 route 가 일일 상한을 건다.
//  · anthropic: Claude API — 환경변수 ANTHROPIC_API_KEY 가 있을 때만(LAW-STORE-1201: Pages preview env 에만 등록). 모델 AI_MODEL(기본 claude-sonnet-5-5).
//    route 가 하루 호출 수·월 비용(USD, 실제 토큰 기준) 한도를 넘으면 workers-ai 로 자동 전환한다.
//  선택: 환경변수 AI_PROVIDER = workers-ai | anthropic, AI_MODEL = 모델 ID(비우면 공급자 기본값).
// 입력·출력 본문은 저장하거나 로그로 남기지 않는다(console 출력 없음).

export type GenIn = { system: string; user: string; maxTokens: number; temperature: number; model?: string };
export type GenOut = { text: string; model: string; usage?: { input: number; output: number } };
export interface TextProvider { name: string; defaultModel: string; generate(i: GenIn): Promise<GenOut> }

type AiBinding = { run(model: string, input: unknown, opts?: unknown): Promise<unknown> };
export type ProviderEnv = { AI?: AiBinding; AI_PROVIDER?: string; AI_MODEL?: string; ANTHROPIC_API_KEY?: string };

/** Workers AI 기본 모델 — 2026-12-01 한국어 출력 비교 후 선택(보고서 ~/DONE_law_ai_1201.md) */
export const WORKERS_DEFAULT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
/** 무료 할당으로 쓸 수 있는 모델만(유료 결제수단 필요 모델 제외). 뉴런/백만 토큰 [입력, 출력] — CF 요금표 2026-11-18 */
export const WORKERS_MODELS: Record<string, [number, number]> = {
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast": [26668, 204805],
  "@cf/meta/llama-4-scout-17b-16e-instruct": [24545, 77273],
  "@cf/openai/gpt-oss-120b": [31818, 68182],
  "@cf/openai/gpt-oss-20b": [18182, 27273],
  "@cf/google/gemma-4-26b-a4b-it": [9091, 27273],
  "@cf/mistralai/mistral-small-3.1-24b-instruct": [31876, 50488],
  "@cf/qwen/qwen3-30b-a3b-fp8": [4625, 30475],
  "@cf/zai-org/glm-4.7-flash": [5500, 36400],
  "@cf/nvidia/nemotron-3-120b-a12b": [45455, 136364],
};
export const neuronsFor = (model: string, u?: { input: number; output: number }) => {
  const r = WORKERS_MODELS[model];
  return r && u ? Math.ceil((u.input * r[0] + u.output * r[1]) / 1e6) : 0;
};

/** Workers AI 응답 모양이 모델마다 달라(response / choices / output) 모두 받는다 */
function extractText(r: unknown): string {
  const o = r as Record<string, unknown>;
  if (typeof o?.response === "string") return o.response;
  if (o?.response && typeof o.response === "object") return JSON.stringify(o.response);
  const ch = (o?.choices as { message?: { content?: unknown } }[] | undefined)?.[0]?.message?.content;
  if (typeof ch === "string") return ch;
  if (Array.isArray(o?.output)) {
    const parts: string[] = [];
    for (const it of o.output as { type?: string; content?: { type?: string; text?: string }[] }[])
      if (it.type === "message") for (const c of it.content || []) if (c.text && c.type !== "reasoning_text") parts.push(c.text);
    if (parts.length) return parts.join("\n");
  }
  if (typeof o?.output_text === "string") return o.output_text;
  return "";
}
function extractUsage(r: unknown): { input: number; output: number } | undefined {
  const u = (r as { usage?: Record<string, number> })?.usage;
  if (!u) return undefined;
  return { input: u.prompt_tokens ?? u.input_tokens ?? 0, output: u.completion_tokens ?? u.output_tokens ?? 0 };
}

export function workersAi(env: ProviderEnv): TextProvider {
  return {
    name: "workers-ai",
    defaultModel: env.AI_MODEL && WORKERS_MODELS[env.AI_MODEL] ? env.AI_MODEL : WORKERS_DEFAULT_MODEL,
    async generate(i) {
      if (!env.AI) throw new Error("no_binding");
      const model = i.model && WORKERS_MODELS[i.model] ? i.model : this.defaultModel;
      const input: Record<string, unknown> = {
        messages: [{ role: "system", content: i.system }, { role: "user", content: i.user }],
        max_tokens: i.maxTokens,
        temperature: i.temperature,
      };
      if (model.includes("gpt-oss")) input.reasoning = { effort: "low" };
      // LAW-UPLOAD-1201(보스 8693): 세 번째 인자 { gateway } 를 넣지 않는다 — AI Gateway 를 거치면 요청 본문이 게이트웨이 로그에 남을 수 있다.
      const r = await env.AI.run(model, input);
      return { text: extractText(r), model, usage: extractUsage(r) };
    },
  };
}

/** Claude 요금(USD / 백만 토큰 [입력, 출력]) — Anthropic 공식 요금, 2026-12-01 확인. 사고(thinking) 토큰은 출력으로 과금된다. */
export const CLAUDE_PRICE: Record<string, [number, number]> = {
  "claude-sonnet-5-5": [2, 10],
  "claude-sonnet-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
  "claude-haiku-4-5": [1, 5],
  "claude-opus-5-5": [4, 20],
};
/** 실제 사용 토큰으로 계산한 비용(USD). 모르는 모델이면 표의 가장 비싼 값으로(한도 계산을 보수적으로) */
export const usdFor = (model: string, u?: { input: number; output: number }) => {
  if (!u) return 0;
  const r = CLAUDE_PRICE[model] || CLAUDE_PRICE[Object.keys(CLAUDE_PRICE).find((k) => model.startsWith(k)) || ""] || [4, 20];
  return (u.input * r[0] + u.output * r[1]) / 1e6;
};
/** 2026-11-30 폐기된 모델 — AI_MODEL 에 남아 있어도 쓰지 않는다 */
const RETIRED = new Set(["claude-sonnet-4-5"]);
export const ANTHROPIC_DEFAULT_MODEL = "claude-sonnet-5-5";

export function anthropic(env: ProviderEnv): TextProvider {
  const want = (env.AI_MODEL || "").trim();
  return {
    name: "anthropic",
    defaultModel: want && want.startsWith("claude-") && !RETIRED.has(want) ? want : ANTHROPIC_DEFAULT_MODEL,
    async generate(i) {
      if (!env.ANTHROPIC_API_KEY) throw new Error("no_key");
      const { default: Anthropic } = await import("@anthropic-ai/sdk");
      const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 50_000 });
      const model = this.defaultModel;
      // Sonnet 5.5: temperature 등 표본 추출 값은 기본값 외 400 → 보내지 않는다. 사고는 적응형(기본), 깊이는 effort 로.
      // 안전 분류기가 거절하면 서버 쪽 fallback("default")이 같은 요청을 다른 모델로 이어 쓴다(응답 model 로 확인).
      const msg = await client.beta.messages.create({
        model,
        max_tokens: i.maxTokens + 6000,
        system: i.system,
        messages: [{ role: "user", content: i.user }],
        output_config: { effort: "medium" },
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
      });
      if (msg.stop_reason === "refusal") throw new Error("refusal");
      const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
      const u = msg.usage as { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null };
      const input = u.input_tokens + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
      return { text, model: msg.model || model, usage: { input, output: u.output_tokens } };
    },
  };
}

export function pickProvider(env: ProviderEnv): TextProvider | null {
  const want = (env.AI_PROVIDER || "workers-ai").toLowerCase();
  if (want === "anthropic") return env.ANTHROPIC_API_KEY ? anthropic(env) : null;
  return env.AI ? workersAi(env) : null;
}
