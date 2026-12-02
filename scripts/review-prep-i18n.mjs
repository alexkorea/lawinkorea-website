#!/usr/bin/env node
/**
 * LAW-I18N-1201(보스 msg 8758) — 사범심사 도구 다국어 사전 검사·생성 (prebuild, review-prep-rules.mjs 다음).
 *   번역 원고(사람이 고치는 곳): content/review-prep/i18n/<en|zh|ja|vi>.yaml
 *     ui:    "한국어 화면 문구(코드의 t("…")·N_("…") 그대로)": "번역"
 *     rules: "rules.yaml·petition.yaml 의 한국어 문구(질문·선택지·서류·교육 카드·경고)": "번역"
 *     → 한국어 원문이 바뀌면 그 줄은 '빠진 번역'이 된다(아래 검사에 나옴 — 화면에는 한국어로 보임).
 *     서류 이름(docs.*.name)·교육 과정 이름은 화면에서 '번역 (한국어 공식 명칭)'으로 자동 병기된다 — 번역에는 한국어를 넣지 않는다.
 *   생성물(고치지 말 것): app/data/review-prep-i18n.<언어>.generated.json  (gitignore)
 * 검사: {자리표시자} 가 한국어 원문과 같은지(다르면 실패), 빠진 번역·안 쓰는 번역 수(경고, --strict 면 실패).
 * 사용: node scripts/review-prep-i18n.mjs [--strict] [--missing <언어>] [--audit]
 *   --missing en : 빠진 한국어 원문을 YAML 로 출력(번역할 목록)
 *   --audit      : 화면 코드에 t()/N_() 로 감싸지 않은 한국어 문자열(번역 누락 후보) 출력
 */
import fs from 'node:fs'
import path from 'node:path'
import yaml from 'js-yaml'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const LANGS = ['en', 'zh', 'ja', 'vi']
const GEN = path.join(ROOT, 'app/data/review-prep-rules.generated.json')
const I18N = path.join(ROOT, 'content/review-prep/i18n')
const args = process.argv.slice(2)

// ── 1) 규칙 문구 — rules.ts localize() 와 같은 기준(번역하지 않는 칸 제외) ──
const NO_TR = new Set(['v', 'id', 'type', 'when', 'q', 'in', 'doc', 'tier', 'status_q', 'use_q', 'kind', 'kinds', 'groups', 'extra_q', 'category', 'no', 'w', 'c', 'need', 'situation', 'max', 'cert', 'required', 'per_child', 'role', 'stay_need_questions'])
// LAW-TR-1202: offenses 는 사건 id 목록(문자열 배열)일 때만 제외 — RULES.offenses(사건 유형 표)는 번역 대상
const isIdList = (k, x) => k === 'offenses' && Array.isArray(x) && x.every((e) => typeof e === 'string')
const data = JSON.parse(fs.readFileSync(GEN, 'utf8'))
const ruleStr = new Set()
function walk(v) {
  if (typeof v === 'string') { if (/[가-힣]/.test(v)) ruleStr.add(v) }
  else if (Array.isArray(v)) v.forEach(walk)
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!NO_TR.has(k) && !isIdList(k, x)) walk(x)
}
walk(data.rules); walk(data.petition)
// LAW-PAY-1202 작성 예시(content/review-prep/examples.yaml) — 외국어 화면은 그 언어 예시 + 한국어 제출본 예시
for (const [k, x] of Object.entries(data.examples || {})) walk(x)
// 관할 관서 이름·안내(jurisdiction.yaml) — 화면에서 t(o.name) 로 보여 준다(번역에 한국어 명칭 괄호 병기)
for (const o of data.jurisdiction?.offices || []) ruleStr.add(o.name)
if (data.jurisdiction?.unknown_note) ruleStr.add(data.jurisdiction.unknown_note)

// ── 2) 화면 문구 — t("…") · N_("…") · tMaybe("…") ──
const SRC_DIRS = ['app/components/review-prep', 'app/lib/review-prep']
const files = []
for (const d of SRC_DIRS) {
  const st = [path.join(ROOT, d)]
  while (st.length) {
    const p = st.pop()
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
      const f = path.join(p, e.name)
      if (e.isDirectory()) st.push(f)
      else if (/\.(tsx?|mjs)$/.test(e.name)) files.push(f)
    }
  }
}
const uiStr = new Map() // 문구 → 처음 나온 파일
const CALL = /\b(?:t|N_|tMaybe)\(\s*"((?:[^"\\\n]|\\.)*)"/g
const unwrapped = []
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8')
  for (const m of src.matchAll(CALL)) {
    const s = JSON.parse(`"${m[1]}"`)
    if (/[가-힣]/.test(s) && !uiStr.has(s)) uiStr.set(s, path.relative(ROOT, f))
  }
  if (args.includes('--audit') && /\/components\//.test(f)) {
    src.split('\n').forEach((ln, i) => {
      const code = ln.replace(/\/\/.*$/, '').replace(/\{\/\*.*?\*\/\}/g, '')
      if (/i18n-ignore/.test(ln) || !/[가-힣]/.test(code)) return
      const stripped = code.replace(CALL, '').replace(/\b(?:t|N_|tMaybe)\(\s*"(?:[^"\\]|\\.)*"/g, '')
      if (/[가-힣]/.test(stripped)) unwrapped.push(`${path.relative(ROOT, f)}:${i + 1}: ${ln.trim().slice(0, 140)}`)
    })
  }
}
if (args.includes('--audit')) {
  console.log(unwrapped.join('\n'))
  console.log(`[review-prep-i18n] 감싸지 않은 한국어 줄 ${unwrapped.length}개`)
  process.exit(0)
}

const ph = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',')
const bad = []
const report = []
const wantAll = new Set([...uiStr.keys(), ...ruleStr])
for (const l of LANGS) {
  const f = path.join(I18N, `${l}.yaml`)
  const src = fs.existsSync(f) ? yaml.safeLoad(fs.readFileSync(f, 'utf8')) || {} : {}
  const dict = { ...(src.rules || {}), ...(src.ui || {}) }
  const out = {}
  let missUi = 0, missRules = 0, unused = 0
  const missing = []
  for (const k of wantAll) {
    const v = dict[k]
    if (typeof v === 'string' && v.trim()) {
      if (ph(k) !== ph(v)) bad.push(`${l}: 자리표시자 다름 "${k}" → "${v}"`)
      // 한국어는 괄호 병기 또는 원문 예시 그대로 옮긴 것(주소 예: 경기도 안산시 — 주소는 한국어로 입력)만 허용
      const vk = v.replace(/[가-힣]+(?:\s+[가-힣]+)*/g, (m) => (k.includes(m) ? '' : m))
      if (/[가-힣]/.test(vk) && !/\(.*[가-힣].*\)|（.*[가-힣].*）/.test(vk)) bad.push(`${l}: 번역에 한국어가 섞임(괄호 병기 아님) "${v}"`)
      out[k] = v
    } else {
      missing.push(k)
      if (uiStr.has(k)) missUi++; else missRules++
    }
  }
  for (const k of Object.keys(dict)) if (!wantAll.has(k)) unused++
  if (args[0] === '--missing' && args[1] === l) {
    const o = { ui: {}, rules: {} }
    for (const k of missing) (uiStr.has(k) ? o.ui : o.rules)[k] = ''
    process.stdout.write(yaml.safeDump(o, { lineWidth: -1 }))
    process.exit(0)
  }
  report.push(`${l}: 화면 ${uiStr.size - missUi}/${uiStr.size} · 규칙 ${ruleStr.size - missRules}/${ruleStr.size}${unused ? ` · 안 쓰는 번역 ${unused}` : ''}`)
  if ((missUi || missRules) && args.includes('--strict')) bad.push(`${l}: 빠진 번역 화면 ${missUi} · 규칙 ${missRules}`)
  const json = JSON.stringify(out)
  const OUT = path.join(ROOT, `app/data/review-prep-i18n.${l}.generated.json`)
  if (!bad.length && (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== json)) fs.writeFileSync(OUT, json)
}
if (bad.length) {
  console.error(`[review-prep-i18n] 실패 ${bad.length}건`)
  for (const b of bad.slice(0, 60)) console.error('  · ' + b)
  process.exit(1)
}
console.log(`[review-prep-i18n] OK — ${report.join(' | ')}`)
