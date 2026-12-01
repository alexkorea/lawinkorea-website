#!/usr/bin/env node
/**
 * LAW-SABEOM-1201 — 사범심사 준비 도구 규칙 설정 검사·생성 (prebuild).
 *   원고(사람이 고치는 곳): content/review-prep/rules.yaml · content/review-prep/petition.yaml
 *   생성물(고치지 말 것):   app/data/review-prep-rules.generated.json  — basis·note·reviewed 를 지운 화면용
 * 검사: 30개 사건 유형(no 1~30)·출입국 위반 항목마다 질문·서류 규칙 ≥1(빈 유형 금지), 없는 질문/서류/묶음 참조,
 *       화면 문구의 금액·확률·보장 표현, seo-gate 금지어(법조 직역 명칭). 위반이면 exit 1.
 * 사용: node scripts/review-prep-rules.mjs [--check]
 */
import fs from 'node:fs'
import path from 'node:path'
import yaml from 'js-yaml'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const RULES = path.join(ROOT, 'content/review-prep/rules.yaml')
const PET = path.join(ROOT, 'content/review-prep/petition.yaml')
const OUT = path.join(ROOT, 'app/data/review-prep-rules.generated.json')
const HIDDEN = new Set(['basis', 'note', 'reviewed'])

const rules = yaml.safeLoad(fs.readFileSync(RULES, 'utf8'))
const pet = yaml.safeLoad(fs.readFileSync(PET, 'utf8'))
const bad = []

// seo-gate 의 금지어를 그대로 쓴다(한 곳에서만 관리)
const seoSrc = fs.readFileSync(path.join(ROOT, 'scripts/seo-gate.mjs'), 'utf8')
const bannedLine = seoSrc.split('\n').find((l) => l.startsWith('export const BANNED_TERMS'))
const BANNED_TERMS = bannedLine ? eval(bannedLine.replace(/^export const BANNED_TERMS =/, '(').replace(/;\s*$/, ')')) : null
if (!BANNED_TERMS) bad.push('seo-gate BANNED_TERMS 를 읽지 못함')
const MONEY = /\d[\d,]*\s*(만\s*)?원(?![가-힣])|₩|\bKRW\b/
const PROMISE = /보장|확률|감경\s*점수|반드시\s*(허가|감경|체류)|출국명령을\s*피/

function strip(v) {
  if (Array.isArray(v)) return v.map(strip)
  if (v && typeof v === 'object') {
    const o = {}
    for (const [k, x] of Object.entries(v)) if (!HIDDEN.has(k)) o[k] = strip(x)
    return o
  }
  return v
}
function scanText(v, where) {
  if (typeof v === 'string') {
    if (MONEY.test(v)) bad.push(`${where}: 금액 표기 "${v}"`)
    if (PROMISE.test(v)) bad.push(`${where}: 확률·보장 표현 "${v}"`)
    if (BANNED_TERMS) { BANNED_TERMS.lastIndex = 0; if (BANNED_TERMS.test(v)) bad.push(`${where}: 금지어 "${v}"`) }
  } else if (Array.isArray(v)) v.forEach((x, i) => scanText(x, `${where}[${i}]`))
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) scanText(x, `${where}.${k}`)
}

const Q = rules.questions || {}
const D = rules.docs || {}
const G = rules.groups || {}
const DS = rules.doc_sets || {}
const condRefs = (c, where) => {
  if (!c) return
  if (c.q && !Q[c.q]) bad.push(`${where}: 조건이 없는 질문 '${c.q}' 참조`)
  for (const k of ['all', 'any']) if (c[k]) c[k].forEach((x) => condRefs(x, where))
  if (c.not) condRefs(c.not, where)
}
for (const [id, q] of Object.entries(Q)) {
  if (!q.label) bad.push(`질문 ${id}: label 없음`)
  if (['single', 'multi'].includes(q.type) && !(q.options || []).length) bad.push(`질문 ${id}: options 없음`)
  condRefs(q.when, `질문 ${id}`)
}
for (const [g, ids] of Object.entries(G)) for (const id of ids) if (!Q[id]) bad.push(`묶음 ${g}: 없는 질문 ${id}`)
const docRule = (r, where) => {
  if (!D[r.doc]) bad.push(`${where}: 없는 서류 ${r.doc}`)
  if (!['core', 'support'].includes(r.tier)) bad.push(`${where}: tier 는 core|support (${r.tier})`)
  if (r.status_q && !Q[r.status_q]) bad.push(`${where}: 없는 status_q ${r.status_q}`)
  condRefs(r.when, where)
}
for (const [g, list] of Object.entries(DS)) list.forEach((r, i) => docRule(r, `서류묶음 ${g}[${i}]`))
;(rules.common_docs || []).forEach((r, i) => docRule(r, `공통서류[${i}]`))
for (const n of rules.stay_needs || []) for (const d of n.docs) if (!D[d]) bad.push(`체류사정 ${n.id}: 없는 서류 ${d}`)

function checkCase(o, kind) {
  const qs = new Set([...(o.groups || []).flatMap((g) => { if (!G[g]) bad.push(`${kind} ${o.id}: 없는 묶음 ${g}`); return G[g] || [] }), ...(o.extra_q || [])])
  for (const q of o.extra_q || []) if (!Q[q]) bad.push(`${kind} ${o.id}: 없는 질문 ${q}`)
  const ds = [...(o.groups || []).flatMap((g) => DS[g] || []), ...(o.extra_docs || [])]
  ;(o.extra_docs || []).forEach((r, i) => docRule(r, `${kind} ${o.id}.extra_docs[${i}]`))
  if (!qs.size) bad.push(`${kind} ${o.id}(${o.label}): 추가 질문 0개 — 빈 유형 금지`)
  if (!ds.length) bad.push(`${kind} ${o.id}(${o.label}): 서류 규칙 0개 — 빈 유형 금지`)
  if (!o.basis) bad.push(`${kind} ${o.id}: basis(근거) 비어 있음`)
  if (!o.reviewed) bad.push(`${kind} ${o.id}: reviewed(검토일) 비어 있음`)
  return { q: qs.size, d: ds.length }
}
const offs = rules.offenses || []
const nos = offs.map((o) => o.no).sort((a, b) => a - b)
if (offs.length !== 30 || nos.some((n, i) => n !== i + 1)) bad.push(`사건 유형은 no 1~30 이 정확히 30개여야 함(지금 ${offs.length}개)`)
const ids = new Set()
const table = []
for (const o of offs) {
  if (ids.has(o.id)) bad.push(`사건 id 중복 ${o.id}`); ids.add(o.id)
  if (!(rules.categories || []).some((c) => c.id === o.category)) bad.push(`사건 ${o.id}: 없는 분류 ${o.category}`)
  table.push({ no: o.no, id: o.id, label: o.label, ...checkCase(o, '사건') })
}
const iv = rules.immigration_violations || []
if (iv.length < 5) bad.push(`출입국 위반 항목 ${iv.length}개(5개 이상)`)
for (const o of iv) table.push({ no: '출입국', id: o.id, label: o.label, ...checkCase(o, '출입국 위반') })
for (const r of pet.roles || []) if (!(r.questions || []).length) bad.push(`탄원인 ${r.id}: 추가 질문 0개`)

const out = { rules: strip(rules), petition: strip(pet) }
scanText(out, 'rules')

if (bad.length) {
  console.error(`[review-prep-rules] 실패 ${bad.length}건`)
  for (const b of bad) console.error('  · ' + b)
  process.exit(1)
}
if (!process.argv.includes('--check')) {
  const json = JSON.stringify(out)
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== json) fs.writeFileSync(OUT, json)
}
if (process.argv.includes('--table')) console.table(table)
console.log(`[review-prep-rules] OK — 사건 ${offs.length}개 + 출입국 위반 ${iv.length}개, 질문 ${Object.keys(Q).length}개, 서류 ${Object.keys(D).length}개, 탄원인 유형 ${(pet.roles || []).length}개`)
