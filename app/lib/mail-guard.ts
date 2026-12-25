// FORM-MAILSEC-1225 — 손님 주소로 나가는 확인메일 악용 막기(f4visa·f6visa·lawinkorea·kocation·hanvietvisa·form-gateway 같은 파일).
// 하는 일: ① 손님 메일에 실리는 글자를 무해하게(태그·자동 링크) ② 같은 접속자 반복 접수 제한 ③ 같은 받은편지함 반복 발송 제한.
// 유료 기능·새 설정 없음: 같은 서버 안은 메모리, 같은 지역은 Cache API. 둘 다 지역을 넘지 못하므로
// 손님 메일은 Resend 의 Idempotency-Key(전 세계 공통)로 한 번 더 막는다. (visaskorea functions/_calc-guard.ts 와 같은 방식)

const MIN = 60 * 1000
const DAY = 24 * 60 * MIN
type Limit = { ms: number; max: number }
const IP_LIMITS: Limit[] = [{ ms: 10 * MIN, max: 15 }, { ms: DAY, max: 60 }] // 학원·회사처럼 한 회선을 같이 쓰는 손님들이 막히지 않는 값
const WORKER_LIMITS: Limit[] = [{ ms: 10 * MIN, max: 60 }, { ms: DAY, max: 300 }] // 앞단 Worker 주소 하나에 여러 손님이 섞여 있어 넉넉하게
const MAIL_WINDOW = 4 * 60 * MIN
const MAIL_LIMITS: Limit[] = [{ ms: MAIL_WINDOW, max: 1 }, { ms: DAY, max: 3 }]

export function esc(v: unknown): string {
  return String(v ?? "").replace(/[&<>"'`]/g, (c) => `&#${c.charCodeAt(0)};`)
}

/**
 * 손님 메일에 되비추는 값. 내용은 남기되 메일 앱이 저절로 링크로 바꾸지 못하게 한다
 * (https://a.com/x → a. com/x). HTML 에 넣을 때는 이 뒤에 esc 를 한 번 더 거친다.
 */
export function mailText(v: unknown, max = 100): string {
  const s = (typeof v === "string" || typeof v === "number" ? String(v) : "")
    .slice(0, 8000)
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u2028\u2029]/g, " ")
    .replace(/[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "")
    .replace(/[a-z][a-z0-9+.-]*:\/\//gi, " ")
    .replace(/[.\uFF0E\u2024](?=[\p{L}\p{M}])/gu, ". ")
    .replace(/[\u3002\uFF61](?=[a-z0-9])/gi, "$& ")
    .trim()
  return cut(s, max)
}
/** 이름처럼 한 줄이어야 하는 값(메일 제목에도 쓴다) */
export function mailLine(v: unknown, max = 60): string {
  return cut(mailText(v, 8000).replace(/\s+/g, " ").trim(), max)
}
function cut(s: string, max: number): string {
  const a = [...s]
  return a.length > max ? a.slice(0, max).join("") + "…" : s
}

/** 같은 받은편지함으로 가는 주소를 하나로 본다(대소문자, +꼬리표, gmail 의 점). */
export function mailbox(email: string): string {
  const e = email.trim().toLowerCase()
  const at = e.lastIndexOf("@")
  let user = e.slice(0, at).split("+")[0]
  let host = e.slice(at + 1)
  if (host === "googlemail.com") host = "gmail.com"
  if (host === "gmail.com") user = user.replace(/\./g, "")
  return `${user}@${host}`
}

/**
 * IPv6 는 한 사람이 끝자리를 마음대로 바꿀 수 있어 앞 4묶음(/64)만 본다.
 * 2a06:98c0:3600:: 는 사이트 앞의 다른 Cloudflare Worker 가 부른 것이다 — 모든 손님이 이 주소 하나로 보이므로 «worker» 하나로 묶어 따로 센다.
 */
export function visitorKey(ip: string | null | undefined): string {
  const s = (ip || "").trim().toLowerCase()
  if (!s) return "unknown"
  if (s.startsWith("2a06:98c0:3600:")) return "worker"
  if (!s.includes(":") || s.includes(".")) return s
  const [a, b] = s.split("::")
  const head = a ? a.split(":") : []
  const tail = b ? b.split(":") : []
  const full = b === undefined ? head : [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), ...tail]
  return full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":")
}

const memory = new Map<string, number[]>()
/** 기록 장치가 답을 안 주면 1초만 기다린다 — 접수가 함께 멈추지 않게. */
const soon = <T,>(p: Promise<T>): Promise<T | undefined> => Promise.race([p, new Promise<undefined>((r) => setTimeout(() => r(undefined), 1000))])

async function hash(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 40)
}
async function store(): Promise<Cache | null> {
  try { return typeof caches === "undefined" ? null : (await soon(caches.open("form-mail-limit"))) ?? null } catch { return null }
}

/** host = 그 사이트의 실제 도메인(Cache API 는 자기 도메인 주소여야 안전하다). 한도 안이면 한 번 쓴 것으로 적고 true. 기록 장치가 고장 나도 문의 접수를 막지 않는다(메모리만 본다). */
async function claim(kind: string, host: string, id: string, limits: Limit[]): Promise<boolean> {
  const key = `${kind}-${await hash(`${kind}|${host}|${id}`)}`
  const url = `https://${host}/__form-limit/${key}`
  const keep = Math.max(...limits.map((l) => l.ms))
  const cache = await store()
  let shared: number[] = []
  try {
    const hit = cache && (await soon(cache.match(url)))
    if (hit) shared = ((await soon(hit.json())) as unknown[]).filter((t): t is number => typeof t === "number")
  } catch { /* 못 읽으면 메모리만 */ }
  // 여기부터 memory.set 까지 await 가 없어야 동시에 들어온 요청이 함께 통과하지 못한다
  const now = Date.now()
  if (memory.size > 5000) for (const [k, v] of memory) if (!v.some((t) => now - t < 10 * MIN)) memory.delete(k)
  const list = [...new Set([...(memory.get(key) || []), ...shared])].filter((t) => now - t < keep).sort((a, b) => a - b)
  if (limits.some((l) => list.filter((t) => now - t < l.ms).length >= l.max)) return false
  let mine = now
  while (list.includes(mine)) mine++
  list.push(mine)
  memory.set(key, list)
  try {
    if (cache) await soon(cache.put(url, new Response(JSON.stringify(list), { headers: { "content-type": "application/json", "cache-control": `max-age=${keep / 1000}` } })))
  } catch (e) { console.error("[mail-guard] 기록 실패", String(e)) }
  return true
}

/** 같은 접속자: 10분 15건·하루 60건(앞단 Worker 묶음은 10분 60건·하루 300건). 넘으면 false — 호출부가 429 로 답하고 아무것도 보내지 않는다. */
export async function allowVisitor(host: string, ip: string | null | undefined): Promise<boolean> {
  const who = visitorKey(ip)
  if (who === "unknown") return true // 접속자를 모르면(로컬 등) 여기서는 막지 않는다. 받은편지함 제한은 그대로 걸린다
  return claim("ip", host, who, who === "worker" ? WORKER_LIMITS : IP_LIMITS)
}

/**
 * 손님 확인메일을 보내도 되면 Idempotency-Key 값을, 한도를 넘었으면 null 을 준다.
 * 같은 받은편지함에 4시간 1통·하루 3통. null 이어도 문의 접수와 사무소 알림은 그대로 진행한다.
 */
export async function customerMailKey(host: string, email: string): Promise<string | null> {
  const box = mailbox(email)
  if (!(await claim("mail", host, box, MAIL_LIMITS))) return null
  return `form-${await hash(`${host}|${box}`)}-${Math.floor(Date.now() / MAIL_WINDOW)}`
}
