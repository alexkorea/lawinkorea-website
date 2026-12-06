#!/usr/bin/env node
// DEPLOY-FAIL-ALERT(맥7, 2026-12-06): Cloudflare Pages 한도(함수 비압축 25 MiB · 파일 하나 25 MiB)를 업로드 전에 잡는다.
// 12-03~05 일일 블로그 배포가 handler.mjs 25 MiB 초과(code 8000101)로 3일 연속 실패했는데 아무도 몰랐다.
//   node scripts/bundle-size-gate.mjs [업로드 폴더=.open-next/assets]   (scripts/deploy.sh 가 업로드 직전에 부른다)
// FAIL(rc=1): handler.mjs ≥ 24 MiB · 업로드 폴더 파일 하나 ≥ 24 MiB · 앱 코드가 본문 포함 전체본 app/data/blog-posts-data 를 import.
// WARN: handler.mjs ≥ 22 MiB(무엇이 큰지 상위 입력 5개) · 10 MiB 넘으면 '목표 초과' 한 줄(큰 입력부터: 큰 JSON·생성물 import 금지, 데이터는 public/ + env.ASSETS).
// ik(scripts/bundle-size-gate.mjs)·f6 와 같은 역할.
import fs from 'node:fs'
import path from 'node:path'
const ROOT = process.cwd()
const UP = path.resolve(ROOT, process.argv[2] || '.open-next/assets')
const MiB = 1048576, FAIL = 24 * MiB, WARN = 22 * MiB, GOAL = 10 * MiB
let bad = 0
const H = path.join(ROOT, '.open-next/server-functions/default/handler.mjs')
if (!fs.existsSync(H)) { console.error('[bundle-size-gate] handler.mjs 없음 — opennextjs-cloudflare build 뒤에 부를 것'); process.exit(2) }
const size = fs.statSync(H).size
const top = () => {
  try {
    const m = JSON.parse(fs.readFileSync(H + '.meta.json', 'utf8'))
    const ins = Object.values(m.outputs)[0].inputs
    return Object.entries(ins).sort((a, b) => b[1].bytesInOutput - a[1].bytesInOutput).slice(0, 5)
      .map(([k, v]) => `    ${(v.bytesInOutput / MiB).toFixed(2)} MiB ${k.replace(/^.*\.next\//, '.next/')}`).join('\n')
  } catch { return '    (meta.json 없음)' }
}
const line = `[bundle-size-gate] handler.mjs ${(size / MiB).toFixed(2)} MiB (FAIL ≥ 24, WARN ≥ 22, 한도 25, 목표 < 10)`
if (size >= FAIL) { console.error(`${line} — FAIL\n${top()}`); bad++ }
else if (size >= WARN) console.log(`${line} — WARN\n${top()}`)
else console.log(`${line} — ${size >= GOAL ? 'PASS(목표 10 MiB 초과)' : 'PASS'}`)
// 업로드 폴더(_worker.js 포함)에서 한도 근처 파일
const over = []
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.isFile()) { const s = fs.statSync(p).size; if (s >= FAIL) over.push([p, s]) } } }
if (fs.existsSync(UP)) walk(UP); else { console.error(`[bundle-size-gate] 업로드 폴더 없음: ${UP}`); bad++ }
for (const [p, s] of over) { console.error(`[bundle-size-gate] FAIL 파일 ${path.relative(ROOT, p)} = ${(s / MiB).toFixed(2)} MiB ≥ 24 MiB — 업로드 중단`); bad++ }
// 앱 코드가 전체본을 import 하면 본문(5 MiB+)이 다시 번들에 들어간다
const hits = []
const RE = /from\s+["'][^"']*blog-posts-data["']|import\(\s*["'][^"']*blog-posts-data["']\s*\)/
const scan = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') scan(p) } else if (/\.(tsx?|jsx?|mjs)$/.test(e.name) && RE.test(fs.readFileSync(p, 'utf8'))) hits.push(path.relative(ROOT, p)) } }
for (const d of ['app', 'lib', 'components']) if (fs.existsSync(path.join(ROOT, d))) scan(path.join(ROOT, d))
if (hits.length) { console.error(`[bundle-size-gate] 앱 코드가 app/data/blog-posts-data 를 import — FAIL (blog-posts-meta + app/lib/post-body.ts 를 쓸 것): ${hits.join(', ')}`); bad++ }
if (!bad) console.log(`[bundle-size-gate] OK — 24 MiB 넘는 파일 0개 (${path.relative(ROOT, UP)})`)
process.exit(bad ? 1 : 0)
