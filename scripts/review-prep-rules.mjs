#!/usr/bin/env node
/**
 * LAW-SABEOM-1201 — 사범심사 준비 도구 규칙 설정 검사·생성 (prebuild).
 *   원고(사람이 고치는 곳): content/review-prep/rules.yaml · content/review-prep/petition.yaml
 *   생성물(고치지 말 것):   app/data/review-prep-rules.generated.json  — basis·note·reviewed 를 지운 화면용
 * 검사: 30개 사건 유형(no 1~30)·출입국 위반 항목마다 질문·서류 규칙 ≥1(빈 유형 금지), 없는 질문/서류/묶음 참조,
 *       화면 문구의 금액·확률·보장 표현, seo-gate 금지어(법조 직역 명칭). 위반이면 exit 1.
 * LAW-DOCS-1201: 자녀별 질문({c:…} 조건)·교육 카드(edu.programs)·선택지 조건 검사, 그리고
 *   피해자 연락 금지 규칙 — 규칙 원고·탄원 질문·문서 조립 코드(compose.ts)의 자동 문구에
 *   '피해자(보호 대상자)에게 직접 또는 다른 사람을 통해 탄원·합의·연락을 요청하라'는 문장이 있으면 실패.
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
// LAW-PAY-1202(보스 9078) 작성 예시 원고 — 칸마다 [예시 넣기]
const EXA = path.join(ROOT, 'content/review-prep/examples.yaml')
const exa = yaml.safeLoad(fs.readFileSync(EXA, 'utf8'))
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
const CQ = rules.children?.questions || {}
const condRefs = (c, where) => {
  if (!c) return
  if (c.q && !Q[c.q]) bad.push(`${where}: 조건이 없는 질문 '${c.q}' 참조`)
  if (c.c && !CQ[c.c]) bad.push(`${where}: 조건이 없는 자녀 질문 '${c.c}' 참조`)
  if (c.need && !(rules.stay_needs || []).some((n) => n.id === c.need)) bad.push(`${where}: 없는 체류 사정 '${c.need}' 참조`)
  if (c.offense && ![...(rules.offenses || []), ...(rules.immigration_violations || [])].some((o) => o.id === c.offense)) bad.push(`${where}: 없는 사건 '${c.offense}' 참조`)
  for (const k of ['all', 'any']) if (c[k]) c[k].forEach((x) => condRefs(x, where))
  if (c.not) condRefs(c.not, where)
}
for (const [id, q] of Object.entries(Q)) {
  if (!q.label) bad.push(`질문 ${id}: label 없음`)
  if (['single', 'multi'].includes(q.type) && !(q.options || []).length) bad.push(`질문 ${id}: options 없음`)
  condRefs(q.when, `질문 ${id}`)
  for (const o of q.options || []) condRefs(o.when, `질문 ${id} 선택지 ${o.v}`)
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
for (const n of rules.stay_needs || []) (n.docs || []).forEach((r, i) => docRule(r, `체류사정 ${n.id}[${i}]`))
if (!rules.stay_needs?.some((n) => n.per_child)) bad.push('자녀별 입력(per_child) 체류 사정이 없음')
const CH = rules.children || {}
for (const k of ['label', 'school', 'lives_with', 'my_care', 'if_leave']) if (!CQ[k]) bad.push(`자녀 질문 ${k} 없음(국내 재학→거주→돌봄→출국 시 변화 순서)`)
for (const [id, q] of Object.entries(CQ)) { if (!q.label) bad.push(`자녀 질문 ${id}: label 없음`); condRefs(q.when, `자녀 질문 ${id}`) }
;(CH.docs || []).forEach((r, i) => docRule(r, `자녀 서류[${i}]`))
;(CH.once || []).forEach((r, i) => docRule(r, `자녀 1회 서류[${i}]`))
// 교육 카드
const EDU = rules.edu || {}
const allCaseIds = new Set([...(rules.offenses || []), ...(rules.immigration_violations || [])].map((o) => o.id))
for (const k of EDU.kinds || []) {
  for (const f of ['name', 'org', 'date', 'status']) if (!Q[`edu_${k}_${f}`]) bad.push(`교육 근거 ${k}: 질문 edu_${k}_${f} 없음`)
  if (k !== 'license' && !(EDU.programs || []).some((p) => p.kind === k && !(p.offenses || []).length)) bad.push(`교육 근거 ${k}: 모든 사건용 기본 카드(offenses: []) 없음`)
  if (!(EDU.programs || []).some((p) => p.kind === k)) bad.push(`교육 근거 ${k}: 카드 없음`)
}
const bOpts = (Q.edu_basis?.options || []).map((o) => o.v)
for (const v of ['court', 'pros', 'license', 'voluntary', 'none', 'unknown']) if (!bOpts.includes(v)) bad.push(`edu_basis 선택지 ${v} 없음(6택)`)
for (const p of EDU.programs || []) {
  for (const f of ['id', 'kind', 'name', 'target', 'where', 'evidence']) if (!p[f]) bad.push(`교육 카드 ${p.id}: ${f} 없음`)
  if (typeof p.cert !== 'boolean') bad.push(`교육 카드 ${p.id}: cert(true|false) 없음`)
  if (!(EDU.kinds || []).includes(p.kind)) bad.push(`교육 카드 ${p.id}: 없는 근거 ${p.kind}`)
  for (const o of p.offenses || []) if (!allCaseIds.has(o)) bad.push(`교육 카드 ${p.id}: 없는 사건 ${o}`)
  // 기관 연락처(전화번호)는 근거(basis)에 공식 사이트 확인 기록이 있어야 한다
  if (/\b1\d{3}(-\d{4})?\b/.test(p.where || '') && !/(\.go\.kr|\.or\.kr)/.test(p.basis || '')) bad.push(`교육 카드 ${p.id}: 연락처가 있는데 basis 에 공식 사이트 확인 기록 없음`)
}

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
// LAW-PAY-1201 추가 9: 탄원인 유형별 작성자 정보(생년월일 필수, 신분증 번호 칸 금지)
if (!(pet.writer_common || []).some((q) => q.id === 'w_birth' && q.required)) bad.push('writer_common: 생년월일(w_birth, required) 없음')
for (const r of pet.roles || []) {
  const ws = [...(pet.writer_common || []), ...((pet.writer || {})[r.id] || [])]
  if (!(pet.writer || {})[r.id]?.length) bad.push(`작성자 정보: 유형 ${r.id} 칸 없음`)
  for (const q of ws) {
    if (/등록번호|여권번호|주민번호|신분증\s*번호를\s*적어/.test(q.label)) bad.push(`작성자 정보 ${r.id}.${q.id}: 신분증 번호 칸 금지`)
    if (q.when && !ws.some((x) => x.id === q.when.w)) bad.push(`작성자 정보 ${r.id}.${q.id}: 없는 칸 ${q.when.w} 조건`)
    if (['single', 'multi'].includes(q.type) && !(q.options || []).length) bad.push(`작성자 정보 ${r.id}.${q.id}: options 없음`)
  }
}
const roleIds = new Set((pet.roles || []).map((r) => r.id))
for (const [rel, roles] of Object.entries(pet.victim_hide_roles || {})) {
  if (!(Q.victim_relation?.options || []).some((o) => o.v === rel)) bad.push(`victim_hide_roles: victim_relation 에 없는 값 ${rel}`)
  for (const r of roles) if (!roleIds.has(r)) bad.push(`victim_hide_roles.${rel}: 없는 탄원인 유형 ${r}`)
}
for (const [rel, want] of [['spouse', 'spouse'], ['coworker', 'coworker'], ['acquaintance', 'friend']]) if (!(pet.victim_hide_roles?.[rel] || []).includes(want)) bad.push(`victim_hide_roles: ${rel} 이 피해자면 ${want} 탄원 안내를 숨겨야 함`)
;(pet.links || []).forEach((l, i) => { if (!roleIds.has(l.role)) bad.push(`links[${i}]: 없는 탄원인 유형 ${l.role}`); condRefs(l.when, `links[${i}]`) })

// LAW-JURIS-1201 관할표(jurisdiction.yaml) — 시·군·구 하나가 관서 하나에만 걸리는지, 시·도별 시·군·구 수가 맞는지 검사
const JUR = path.join(ROOT, 'content/review-prep/jurisdiction.yaml')
const jur = yaml.safeLoad(fs.readFileSync(JUR, 'utf8'))
{
  const seen = new Map()
  const SIDO = Object.keys(jur.sido_alias || {})
  // 시·도별 시·군·구 수(전부 열거한 시·도만). 2026-07-01 전남광주통합특별시 = 옛 광주 5구 + 전남 22시군
  const COUNT = { 서울특별시: 25, 경기도: 31, 강원특별자치도: 18, 충청북도: 11, 충청남도: 15, 전북특별자치도: 14, 경상북도: 22, 경상남도: 18, 전남광주통합특별시: 27 }
  const per = {}
  for (const o of jur.offices || []) {
    for (const k of ['id', 'name', 'kind', 'addr', 'tel']) if (!o[k]) bad.push(`jurisdiction ${o.id || '?'}: ${k} 없음`)
    if (!/출입국·외국인(청|사무소)/.test(o.name)) bad.push(`jurisdiction ${o.id}: 관서명 형식 "${o.name}"`)
    for (const [sido, list] of Object.entries(o.areas || {})) {
      if (!SIDO.includes(sido)) bad.push(`jurisdiction ${o.id}: 모르는 시·도 ${sido}`)
      for (const sg of list) {
        const key = `${sido} ${sg}`
        if (seen.has(key)) bad.push(`jurisdiction: ${key} 가 ${seen.get(key)}·${o.id} 두 곳에 걸림`)
        seen.set(key, o.id)
        if (sg === '*' && list.length > 1) bad.push(`jurisdiction ${o.id}: ${sido} 에 * 와 개별 이름이 섞임`)
        if (sg !== '*') (per[sido] = per[sido] || new Set()).add(sg)
      }
    }
  }
  for (const [sido] of seen.entries()) { const [sd, sg] = sido.split(' '); if (sg === '*' && per[sd]) bad.push(`jurisdiction: ${sd} 는 * 와 개별 이름이 다른 관서에 섞임`) }
  for (const [sido, n] of Object.entries(COUNT)) if ((per[sido]?.size || 0) !== n) bad.push(`jurisdiction: ${sido} 시·군·구 ${per[sido]?.size || 0}개(기대 ${n})`)
  if (/목동동로|문정동 493/.test(JSON.stringify(jur.offices))) bad.push('jurisdiction: 서울청 옛 주소(목동동로·문정동 493) 금지')
  if (!jur.unknown_note || !/하이코리아/.test(jur.unknown_note)) bad.push('jurisdiction: unknown_note(하이코리아 기관 안내) 없음')
}
// ── 작성 예시 검사(LAW-PAY-1202) — 칸 id 가 실제로 있는지, 예시 모양 ──
{
  const STMT_IDS = ['s1', 's2', 's3', 's4', 's5', 's6']
  const petQ = new Map([...(pet.common || []), ...(pet.roles || []).flatMap((r) => r.questions || [])].map((q) => [q.id, q]))
  const ROLES = new Set((pet.roles || []).map((r) => r.id))
  const exList = (l, where, facts) => {
    if (!Array.isArray(l) || !l.length) { bad.push(`examples ${where}: 예시 목록이 비었음`); return }
    for (const e of l) {
      if (!e || typeof e.text !== 'string' || !/[가-힣]/.test(e.text)) bad.push(`examples ${where}: text 없음`)
      if (facts && !['seen', 'record', 'heard'].includes(e.src)) bad.push(`examples ${where}: 사실 칸 예시는 src(seen·record·heard) 필요`)
      if (/[가-힣]{2,3}\s?(씨|님)\b/.test(e.text || '')) bad.push(`examples ${where}: 실명처럼 보이는 이름 — ○○ 로`)
    }
  }
  if (!exa?.guide) bad.push('examples: guide(예시 넣은 뒤 고치라는 안내) 없음')
  for (const k of STMT_IDS) exList(exa?.statement?.[k], `statement.${k}`)
  for (const k of Object.keys(exa?.statement || {})) if (!STMT_IDS.includes(k)) bad.push(`examples statement.${k}: 없는 반성문 칸`)
  for (const [k, l] of Object.entries(exa?.prep || {})) { if (!Q[k]) bad.push(`examples prep.${k}: 없는 질문`); exList(l, `prep.${k}`) }
  for (const [k, m] of Object.entries(exa?.petition || {})) {
    const q = petQ.get(k)
    if (!q) { bad.push(`examples petition.${k}: 없는 탄원서 질문`); continue }
    for (const [r, l] of Object.entries(m || {})) { if (r !== 'all' && !ROLES.has(r)) bad.push(`examples petition.${k}.${r}: 없는 탄원인 유형`); exList(l, `petition.${k}.${r}`, q.type === 'facts') }
  }
  for (const q of petQ.values()) if (['text', 'longtext', 'facts'].includes(q.type) && !exa?.petition?.[q.id]) bad.push(`examples petition: 질문 ${q.id} 에 예시 없음`)
  for (const [k, v] of Object.entries(exa?.docs || {})) { if (!D[k]) bad.push(`examples docs.${k}: 없는 서류`); if (typeof v !== 'string' || !v.startsWith('예: ')) bad.push(`examples docs.${k}: '예: '로 시작하는 문장이어야 함`) }
}
const out = { rules: strip(rules), petition: strip(pet), jurisdiction: (({ basis: _b, checked: _c, ...r }) => r)(jur), examples: strip(exa) }
scanText(out, 'rules')

// ── 피해자 연락 금지 규칙 (보스 8698 4절) ───────────────────────────────────
// 피해자·보호 대상자에게 직접 또는 제삼자를 통해 탄원·합의·연락을 '요청'하게 하는 문구를 금지한다.
// 금지·부정 문맥('하지 마세요', '않', '금지')은 허용.
export const SOLICIT = /(피해자|상대방|보호\s*대상자|고소인)[^.\n。]{0,25}(탄원|합의|연락|사과)[^.\n。]{0,20}(부탁|요청|받아\s*(오|주|두)|구하|하세요|해\s*주|드리세요|받으세요)|(통해|대신|를\s*시켜)[^.\n。]{0,20}(피해자|상대방)[^.\n。]{0,20}(탄원|합의|연락)/
const NEG = /(하지\s*마|않|금지|말고|마세요|숨|빼)/
function scanSolicit(v, where) {
  if (typeof v === 'string') { if (SOLICIT.test(v) && !NEG.test(v)) bad.push(`${where}: 피해자 탄원·합의·연락 요청 문구 "${v}"`) }
  else if (Array.isArray(v)) v.forEach((x, i) => scanSolicit(x, `${where}[${i}]`))
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) scanSolicit(x, `${where}.${k}`)
}
scanSolicit(out, 'rules')

// ── LAW-PAY-1201 추가 C (보스 8764·8768) ─────────────────────────────────────
// 출입국사실증명은 출입국이 직접 확인 → 화면·서류·문서 어디에도 요구하지 않는다(0건).
// 검찰청 → 공소청(2026-10-02 공소청법 시행): 화면 문구의 '검찰'은 '옛 검찰청' 표기 안에서만.
const composeAll = fs.readFileSync(path.join(ROOT, 'app/lib/review-prep/compose.ts'), 'utf8')
const screenSrc = [JSON.stringify(out), composeAll]
const IMMIG_FACT = /출입국\s*(에\s*관한\s*)?사실\s*증명|immig_fact_cert/
for (const t of screenSrc) if (IMMIG_FACT.test(t)) bad.push(`출입국사실증명이 남아 있음: …${t.match(IMMIG_FACT)[0]}…`)
for (const t of screenSrc) {
  const left = t.replace(/옛\s*검찰청/g, '')
  const m = left.match(/.{0,20}검찰.{0,20}/)
  if (m) bad.push(`'검찰' 표기는 '공소청(옛 검찰청)'으로: …${m[0]}…`)
}
// 수사·재판 중 서류(사건 진행 메모·공소장·재판 자료·출석요구서)는 '형사절차용 참고'(ref)로만
const REF_DOCS = new Set(['case_status_note', 'trial_docs', 'case_progress_docs'])
const allRules = [...(rules.common_docs || []), ...Object.values(DS).flat(), ...offs.flatMap((o) => o.extra_docs || []), ...iv.flatMap((o) => o.extra_docs || [])]
for (const r of allRules) if (REF_DOCS.has(r.doc) && !r.ref && r.when && JSON.stringify(r.when).match(/investigating|on_trial/)) bad.push(`${r.doc}: 진행 중 서류는 ref: true(형사절차용 참고)여야 함`)
for (const r of allRules) if (REF_DOCS.has(r.doc) && !r.ref) bad.push(`${r.doc}: 진행 중 서류가 사범심사 제출 목록에 있음 — ref: true 로`)
const stageOpts = (Q.stage?.options || []).map((o) => o.v)
for (const v of ['no_charge', 'suspended_prosecution', 'fine', 'sentence_suspended', 'probation', 'prison', 'police_closed', 'investigating', 'on_trial', 'unknown']) if (!stageOpts.includes(v)) bad.push(`stage(형사절차 결과) 선택지 ${v} 없음`)
// 문서 조립 코드의 자동 문장(문자열 상수)도 같은 규칙으로 검사
const composeSrc = fs.readFileSync(path.join(ROOT, 'app/lib/review-prep/compose.ts'), 'utf8')
for (const m of composeSrc.matchAll(/(["'`])((?:(?!\1)[^\\\n]|\\.)*[가-힣](?:(?!\1)[^\\\n]|\\.)*)\1/g)) scanSolicit(m[2], 'compose.ts 문자열')
// 자체 시험 — 규칙이 실제로 걸러 내는지
for (const [t, want] of [['피해자에게 탄원서를 부탁하세요', true], ['지인을 통해 피해자에게 합의를 요청', true], ['피해자에게 탄원서를 부탁하지 마세요', false], ['피해자와 합의하였습니다', false]]) {
  if ((SOLICIT.test(t) && !NEG.test(t)) !== want) bad.push(`피해자 연락 금지 규칙 자체 시험 실패: "${t}"`)
}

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
