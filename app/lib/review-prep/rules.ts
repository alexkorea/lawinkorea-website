// LAW-SABEOM-1201 — 규칙 엔진(질문 분기·필요서류 추천). AI 없이 규칙만으로 동작한다.
// 데이터 원고: content/review-prep/rules.yaml · petition.yaml → 생성물 app/data/review-prep-rules.generated.json
import DATA from "../../data/review-prep-rules.generated.json";
import { _registerRulesSwitch, t, N_, type Lang } from "./i18n";

export type Opt = { v: string; label: string; when?: Cond };
export type Question = { label: string; type: "single" | "multi" | "text" | "longtext" | "date" | "status" | "yesno" | "facts"; help?: string; ph?: string; options?: Opt[]; when?: Cond };
export type Cond = { q?: string; c?: string; need?: string; in?: string[]; set?: boolean; offense?: string; situation?: string[]; all?: Cond[]; any?: Cond[]; not?: Cond };
export type DocDef = { name: string; proves: string; how: string; alt?: string };
export type DocRule = { doc: string; tier: "core" | "support"; when?: Cond; status_q?: string; use?: string; pending?: string; /** 형사절차용 참고(사범심사 제출 서류 아님) — 따로 모아 표시 */ ref?: boolean };
export type CaseDef = { id: string; no?: number; category?: string; label: string; groups?: string[]; extra_q?: string[]; extra_docs?: DocRule[]; no_victim_contact?: boolean };
export type StayNeed = { id: string; label: string; docs: DocRule[]; per_child?: boolean };
export type EduProgram = { id: string; kind: string; offenses: string[]; name: string; target: string; where: string; evidence: string; cert: boolean };
export type Child = Record<string, unknown>;
export type PetQ = { id: string; label: string; doc?: string; type: string; help?: string; ph?: string; required?: boolean; options?: Opt[]; /** 작성자 정보 칸 조건: 같은 화면의 다른 칸 값 */ when?: { w: string; in: string[] } };
export type PetRole = { id: string; label: string; questions: PetQ[] };

type Rules = {
  status_options: Opt[];
  situations: Opt[];
  categories: { id: string; label: string }[];
  questions: Record<string, Question>;
  docs: Record<string, DocDef>;
  common_docs: DocRule[];
  stay_needs: StayNeed[];
  stay_need_questions: Record<string, string>;
  groups: Record<string, string[]>;
  doc_sets: Record<string, DocRule[]>;
  offenses: CaseDef[];
  immigration_violations: CaseDef[];
  edu_status_options: Opt[];
  children: { max: number; questions: Record<string, Question>; docs: DocRule[]; once: DocRule[] };
  edu: { kinds: string[]; kind_labels: Record<string, string>; programs: EduProgram[] };
};
export type PetLink = { role: string; when: Cond; ask: string; stmt: string };
type Petition = { source_options: Opt[]; common: PetQ[]; writer_common: PetQ[]; writer: Record<string, PetQ[]>; roles: PetRole[]; victim_warning: string; victim_hide_roles: Record<string, string[]>; victim_hidden_note: string; links: PetLink[] };

// LAW-I18N-1201: RULES·PETITION 은 화면 언어에 맞춰 바꿔 끼운다(ES 모듈 live binding — import 한 쪽에서도 바뀐 값이 보인다).
//  제출용 한국어 문서는 withLang("ko", …) 안에서 만들어 언제나 한국어 규칙을 쓴다.
export const RULES_KO = (DATA as unknown as { rules: Rules }).rules;
export const PETITION_KO = (DATA as unknown as { petition: Petition }).petition;
export let RULES: Rules = RULES_KO;
export let PETITION: Petition = PETITION_KO;
/** 번역 대상이 아닌 칸(값·조건·참조 id) */
const NO_TR = new Set(["v", "id", "type", "when", "q", "in", "doc", "tier", "status_q", "use_q", "kind", "kinds", "groups", "extra_q", "category", "no", "w", "c", "need", "situation", "max", "cert", "required", "per_child", "role", "stay_need_questions"]);
/** LAW-TR-1202: "offenses" 는 교육 과정(programs[].offenses)에선 사건 id 목록(번역 안 함)이지만,
 *  RULES.offenses 는 사건 유형 표(label 번역 필요) — 이름만 보고 통째로 빼면 사건 유형 이름이 외국어 화면에 한국어로 남는다. */
const ID_LIST_KEYS = new Set(["offenses"]);
const isIdList = (k: string, x: unknown) => ID_LIST_KEYS.has(k) && Array.isArray(x) && x.every((e) => typeof e === "string");
function localize<T>(v: T, d: Record<string, string>, path: string[] = []): T {
  if (typeof v === "string") {
    const tr = d[v];
    if (!tr) return v;
    // 서류 이름·교육 과정 이름은 한국어 공식 명칭을 함께 적는다(보스 8758 1)
    const n = path.length;
    if (path[n - 1] === "name" && (path[n - 3] === "docs" || path[n - 3] === "programs")) return `${tr} (${v})` as unknown as T;
    return tr as unknown as T;
  }
  if (Array.isArray(v)) return v.map((x, i) => localize(x, d, [...path, String(i)])) as unknown as T;
  if (v && typeof v === "object") {
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) o[k] = NO_TR.has(k) || isIdList(k, x) ? x : localize(x, d, [...path, k]);
    return o as T;
  }
  return v;
}
const cache: Partial<Record<Lang, { r: Rules; p: Petition }>> = {};


export type Answers = Record<string, unknown>;
export type PrepState = {
  v: 1;
  situation?: string;
  answers: Answers;
  offenses: string[]; // 사건 유형 id + 'unknown_name' + 'other'
  otherText?: string;
  immig: string[];
  needs: string[];
  needAnswers: Record<string, Record<string, string>>;
  /** LAW-DOCS-1201: 자녀별 반복 입력(국내 재학 → 거주 → 돌봄 → 출국 시 변화) */
  children?: Child[];
  docStatus: Record<string, string>;
  updatedAt?: string;
};

export const emptyPrep = (): PrepState => ({ v: 1, answers: {}, offenses: [], immig: [], needs: [], needAnswers: {}, children: [], docStatus: {} });

export let STATUS_LABEL: Record<string, string> = Object.fromEntries(RULES_KO.status_options.map((o) => [o.v, o.label]));
export const caseById = (id: string): CaseDef | undefined => RULES.offenses.find((o) => o.id === id) || RULES.immigration_violations.find((o) => o.id === id);

function asList(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (v === undefined || v === null || v === "") return [];
  return [String(v)];
}
export function isSet(v: unknown): boolean {
  if (Array.isArray(v)) return v.length > 0;
  return v !== undefined && v !== null && String(v).trim() !== "";
}

export function evalCond(c: Cond | undefined, s: PrepState, child?: Child): boolean {
  if (!c) return true;
  if (c.all && !c.all.every((x) => evalCond(x, s, child))) return false;
  if (c.any && !c.any.some((x) => evalCond(x, s, child))) return false;
  if (c.not && evalCond(c.not, s, child)) return false;
  if (c.need && !s.needs.includes(c.need)) return false;
  if (c.c) {
    const v = child?.[c.c];
    if (c.set !== undefined && isSet(v) !== c.set) return false;
    if (c.in && !asList(v).some((x) => c.in!.includes(x))) return false;
  }
  if (c.situation && !c.situation.includes(s.situation || "")) return false;
  if (c.offense && !s.offenses.includes(c.offense) && !s.immig.includes(c.offense)) return false;
  if (c.q) {
    const v = s.answers[c.q];
    if (c.set !== undefined && isSet(v) !== c.set) return false;
    if (c.in && !asList(v).some((x) => c.in!.includes(x))) return false;
  }
  return true;
}

export function selectedCases(s: PrepState): CaseDef[] {
  const out: CaseDef[] = [];
  for (const o of RULES.offenses) if (s.offenses.includes(o.id)) out.push(o);
  for (const o of RULES.immigration_violations) if (s.immig.includes(o.id)) out.push(o);
  return out;
}

export function caseQuestionIds(c: CaseDef): string[] {
  const ids = [...(c.groups || []).flatMap((g) => RULES.groups[g] || []), ...(c.extra_q || [])];
  return [...new Set(ids)];
}

/** 사건별로 물을 질문 — 이미 앞 사건에서 물은 공유 질문은 다시 묻지 않는다(지침: 공유 질문 재사용) */
export function caseQuestionPlan(s: PrepState): { c: CaseDef; ids: string[]; shared: string[] }[] {
  const seen = new Set<string>();
  return selectedCases(s).map((c) => {
    const all = caseQuestionIds(c);
    const ids = all.filter((id) => !seen.has(id));
    const shared = all.filter((id) => seen.has(id));
    ids.forEach((id) => seen.add(id));
    return { c, ids, shared };
  });
}

// ── 형사절차 결과(LAW-PAY-1201 추가 C, 보스 8764) ─────────────────────────────
/** 사범심사는 형사절차가 모두 끝난 뒤 — 수사·재판 중이면 '미리 준비 초안'만 */
export const PENDING_STAGES = ["investigating", "on_trial"];
export const COURT_OUTCOMES = ["fine", "sentence_suspended", "probation", "prison"];
export const FINAL_OUTCOMES = ["no_charge", "suspended_prosecution", ...COURT_OUTCOMES, "police_closed"];
export const isPending = (s: PrepState) => PENDING_STAGES.includes(String(s.answers.stage || ""));
export const isFinalOutcome = (s: PrepState) => FINAL_OUTCOMES.includes(String(s.answers.stage || ""));
/** 출입국에서 연락(출석요구·보완요청·처분)을 받았는데 '수사·재판 중'이라고 답한 모순 상태(보스 8764 4) */
export const noticeButPending = (s: PrepState) => isPending(s) && ["summons", "supplement", "disposition"].includes(s.situation || "");
/** 옛 저장분(진행 단계 stage + crim_result)을 형사절차 결과로 옮긴다 */
export function migratePrep(s: PrepState): PrepState {
  const a = { ...s.answers };
  const st = String(a.stage || "");
  const cr = String(a.crim_result || "");
  const OLD: Record<string, string> = { no_charge: "no_charge", suspended_prosecution: "suspended_prosecution", fine: "fine", suspended_sentence: "probation", prison: "prison" };
  if (["police", "prosecution"].includes(st)) a.stage = "investigating";
  else if (st === "trial") a.stage = "on_trial";
  else if (st === "final") a.stage = OLD[cr] || "unknown";
  else if (!st && OLD[cr]) a.stage = OLD[cr];
  delete a.crim_result; delete a.crim_final;
  return st === String(a.stage || "") && !("crim_result" in s.answers) && !("crim_final" in s.answers) ? s : { ...s, answers: a };
}

/** 탄원인 유형별 작성자 정보 칸(보스 8777) — 공통 + 유형별 */
export const writerFields = (role: string): PetQ[] => [...(PETITION.writer_common || []), ...((PETITION.writer || {})[role] || [])];
export const writerVisible = (q: PetQ, w: Record<string, unknown>) => !q.when || q.when.in.includes(String(w[q.when.w] ?? ""));

export const needsVictimWarning = (s: PrepState) => contactRestricted(s) || hiddenRoles(s).length > 0;

export type Row = {
  key: string;
  doc: string;
  name: string;
  proves: string;
  how: string;
  alt: string;
  tier: "notice" | "core" | "support";
  status: string; // 표시용 라벨
  statusV?: string;
  use?: string;
  /** 증빙 미확보(완료·증빙 있음이 아닌 것) — 결과에 '미확보'로 표시 */
  missing?: boolean;
  /** LAW-JURIS-1201 C3: 1단계에서 올린 서류(보유) — 올린 서류 종류 이름 */
  held?: string;
};
export type Section = { id: string; title: string; rows: Row[] };

const DEFAULT_STATUS_KO = N_("준비 필요");
const DS = () => t(DEFAULT_STATUS_KO);

function makeRow(r: DocRule, s: PrepState, scope: string): Row | null {
  const d = RULES.docs[r.doc];
  if (!d) return null;
  const key = `${scope}:${r.doc}:${r.tier}`;
  let statusV: string | undefined = s.docStatus[key];
  if (!statusV && r.status_q) {
    const a = s.answers[r.status_q];
    if (typeof a === "string" && STATUS_LABEL[a]) statusV = a;
  }
  let status = statusV ? STATUS_LABEL[statusV] || statusV : DS();
  if (!statusV && r.pending) status = t("예정 — {x}", { x: r.pending });
  // 1단계에서 올린 서류는 '보유(올림)' — 사용자가 상태를 직접 고르면 그 값이 우선
  const held = (s as PrepState & { intake?: { held?: Record<string, string> } }).intake?.held?.[r.doc];
  if (held && !s.docStatus[key]) return { key, doc: r.doc, name: d.name, proves: d.proves, how: d.how, alt: d.alt || "", tier: r.tier, status: t("보유(올림) — {x}", { x: t(held) }), statusV: "held", use: r.use, missing: false, held };
  return { key, doc: r.doc, name: d.name, proves: d.proves, how: d.how, alt: d.alt || "", tier: r.tier, status, statusV, use: r.use, missing: statusV !== "done_ev" };
}

/** 결과표 — 통지서 요구 자료 → 공통 서류(1번만) → 사건별 서류(사건마다 전부 유지) */
export function buildChecklist(s: PrepState): Section[] {
  const out: Section[] = [];
  const notice = String(s.answers.notice_requested || "")
    .split(/\n+/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (notice.length)
    out.push({
      id: "notice",
      title: t("통지서에서 요구한 자료"),
      rows: notice.map((n, i) => {
        const key = `notice:${i}`;
        const sv = s.docStatus[key];
        return { key, doc: "notice", name: n, proves: t("통지서에 적힌 요청 자료"), how: t("통지서에 적힌 방법·기한 그대로"), alt: "", tier: "notice" as const, status: sv ? STATUS_LABEL[sv] : DS(), statusV: sv };
      }),
    });

  const common: Row[] = [];
  const refRows: Row[] = [];
  const seen = new Set<string>();
  for (const r of RULES.common_docs) {
    if (!evalCond(r.when, s)) continue;
    const row = makeRow(r, s, "common");
    if (row && !seen.has(r.doc)) { seen.add(r.doc); (r.ref ? refRows : common).push(row); }
  }
  out.push({ id: "common", title: t("공통 서류"), rows: sortTier(common) });

  // 체류 사정(가족) — 상황별 서류 1번씩 + 자녀별 서류(자녀마다 따로)
  const fam: Row[] = [];
  const famSeen = new Set<string>();
  for (const n of RULES.stay_needs) {
    if (!s.needs.includes(n.id)) continue;
    for (const r of n.docs || []) {
      if (famSeen.has(r.doc) || !evalCond(r.when, s)) continue;
      famSeen.add(r.doc);
      const row = makeRow(r, s, "family");
      if (row) fam.push({ ...row, use: r.use || t("체류 사정({x}) 소명", { x: n.label.replace(/\(.*\)/, "") }) });
    }
  }
  const kids = childList(s);
  for (const r of RULES.children.once) {
    if (famSeen.has(r.doc) || !kids.some((k) => evalCond(r.when, s, k))) continue;
    famSeen.add(r.doc);
    const row = makeRow(r, s, "family");
    if (row) fam.push({ ...row, use: r.use || t("자녀 양육 소명") });
  }
  if (fam.length) out.push({ id: "family", title: t("체류 사정 — 가족"), rows: sortTier(fam) });
  kids.forEach((k, i) => {
    const rows: Row[] = [];
    const seenK = new Set<string>();
    for (const r of RULES.children.docs) {
      if (seenK.has(r.doc) || !evalCond(r.when, s, k)) continue;
      seenK.add(r.doc);
      const row = makeRow(r, s, `child${i}`);
      if (row) rows.push(row);
    }
    out.push({ id: `child${i}`, title: t("체류 사정 — 자녀 {x}", { x: childName(k, i) }), rows: sortTier(rows) });
  });

  for (const c of selectedCases(s)) {
    const rules = [...(c.groups || []).flatMap((g) => RULES.doc_sets[g] || []), ...(c.extra_docs || [])];
    const rows: Row[] = [];
    const k = new Set<string>();
    for (const r of rules) {
      if (!evalCond(r.when, s)) continue;
      if (k.has(r.doc)) continue;
      k.add(r.doc);
      const row = makeRow(r, s, c.id);
      if (row && r.ref) { if (!refRows.some((x) => x.doc === r.doc)) refRows.push(row); }
      else if (row) rows.push(row);
    }
    out.push({ id: c.id, title: c.no ? t("사건별 — {x}", { x: c.label }) : t("출입국·체류 위반 — {x}", { x: c.label }), rows: sortTier(rows) });
  }
  // 수사·재판 중 서류 — 사범심사 제출 목록과 따로(보스 8764 3)
  if (refRows.length) out.push({ id: "criminal_ref", title: t("형사절차용 참고 — 사범심사 제출 서류 아님"), rows: refRows });
  if (s.offenses.includes("unknown_name"))
    out.push({ id: "unknown_name", title: t("사건 이름을 모르는 경우"), rows: [{ key: "unknown_name:case_status_note", doc: "case_status_note", name: t("받은 서류(출석요구서·통지서·문자) 전부"), proves: t("어떤 사건으로 조사·재판을 받는지"), how: t("받은 그대로 모아 상담 때 함께 확인"), alt: "", tier: "core", status: DS() }] });
  if (s.offenses.includes("other") && (s.otherText || "").trim())
    out.push({ id: "other", title: t("그 밖의 사건 — {x}", { x: s.otherText }), rows: [{ key: "other:note", doc: "case_status_note", name: t("사건 관련 받은 서류와 경위 메모"), proves: t("사건 내용과 진행 상황"), how: t("받은 서류를 모으고 날짜순으로 정리"), alt: "", tier: "core", status: DS() }] });
  return out;
}
function sortTier(rows: Row[]): Row[] {
  const o = { notice: 0, core: 1, support: 2 } as const;
  return [...rows].sort((a, b) => o[a.tier] - o[b.tier]);
}
// ── 자녀별 입력 ──────────────────────────────────────────────────────────────
export const childList = (s: PrepState): Child[] => (s.needs.includes("child") ? (s.children || []).filter((k) => Object.values(k || {}).some(isSet)) : []);
export function childName(k: Child, i: number): string {
  const l = String(k.label || "").trim() || t("{n}번째 자녀", { n: i + 1 });
  const a = String(k.age || "").trim();
  return a ? `${l}(${a})` : l;
}
export function childOpt(key: string, v: unknown): string {
  const q = RULES.children.questions[key];
  if (!q?.options) return String(v ?? "");
  return asList(v).map((x) => q.options!.find((o) => o.v === x)?.label || x).join(", ");
}

// ── 교육·명령 카드 (보스 8699 6절) ───────────────────────────────────────────
export const EDU_Q = ["edu_src", "edu_basis", ...RULES_KO.edu.kinds.flatMap((k) => ["name", "org", "date", "status"].map((f) => `edu_${k}_${f}`))];
export let EDU_STATUS_LABEL: Record<string, string> = Object.fromEntries(RULES_KO.edu_status_options.map((o) => [o.v, o.label]));
export const isCriminal = (s: PrepState) => s.offenses.length > 0;
export type EduCard = { key: string; kind: string; kindLabel: string; program: string; userName: string; target: string; where: string; userOrg: string; evidence: string; status: string; statusV: string; date: string; certNote: string; disputed: boolean };
export const CERT_ASK = N_("참석·이행 확인서 발급 가능 여부를 기관에 문의");
export function eduCards(s: PrepState): EduCard[] {
  const basis = asList(s.answers.edu_basis);
  const offs = selectedCases(s).map((c) => c.id);
  const disputed = ["partial", "all"].includes(String(s.answers.dispute || ""));
  const out: EduCard[] = [];
  for (const kind of RULES.edu.kinds) {
    if (!basis.includes(kind)) continue;
    const progs = RULES.edu.programs.filter((p) => p.kind === kind);
    // 선택한 사건마다 가장 먼저 맞는 카드 — 같은 카드는 1번만
    const picked = new Map<string, EduProgram>();
    for (const o of offs) { const p = progs.find((x) => x.offenses.includes(o)) || progs.find((x) => !x.offenses.length); if (p) picked.set(p.id, p); }
    if (!picked.size) { const p = progs.find((x) => !x.offenses.length); if (p) picked.set(p.id, p); }
    const a = s.answers;
    const st = String(a[`edu_${kind}_status`] || "");
    const userName = String(a[`edu_${kind}_name`] || "").trim();
    const userOrg = String(a[`edu_${kind}_org`] || "").trim();
    for (const p of picked.values()) {
      const certNote = p.cert && st !== "done_nocert" ? "" : CERT_ASK;
      out.push({ key: `edu:${kind}:${p.id}`, kind, kindLabel: RULES.edu.kind_labels[kind] || kind, program: p.name, userName, target: p.target, where: p.where, userOrg, evidence: p.evidence, statusV: st, status: EDU_STATUS_LABEL[st] || t("이행 상태 미입력"), date: String(a[`edu_${kind}_date`] || ""), certNote, disputed });
    }
  }
  return out;
}

// ── 피해자·보호 대상자 (보스 8698 4절) ───────────────────────────────────────
const ASKS_VICTIM = (s: PrepState) => selectedCases(s).some((c) => (c.groups || []).some((g) => (RULES.groups[g] || []).includes("victim_relation")));
/** 탄원 요청 화면에서 숨길 탄원인 유형 — 피해자가 가족·직장동료면 그 관계 */
export function hiddenRoles(s: PrepState): string[] {
  if (!ASKS_VICTIM(s)) return [];
  return PETITION.victim_hide_roles[String(s.answers.victim_relation || "")] || [];
}
/** 접근·연락 제한이 있는 사건(유형 또는 명령) — 피해자 연락·탄원·합의 요청 문구를 만들지 않는다 */
export function contactRestricted(s: PrepState): boolean {
  if (selectedCases(s).some((c) => c.no_victim_contact)) return true;
  return asList(s.answers.orders).some((x) => ["temp_measure", "interim", "protection"].includes(x));
}
/** 같은 답을 탄원서에 연결 — 조건이 맞고 숨긴 유형이 아닌 것만 */
export function petitionLinks(s: PrepState): PetLink[] {
  const hide = hiddenRoles(s);
  return (PETITION.links || []).filter((l) => !hide.includes(l.role) && evalCond(l.when, s));
}

export const TIER_LABEL = {
  get notice() { return t("통지서에서 요구한 자료"); },
  get core() { return t("사건 설명에 우선 준비"); },
  get support() { return t("해당 시 보강"); },
};

export function optLabel(qid: string, v: unknown): string {
  const q = RULES.questions[qid];
  if (!q) return String(v ?? "");
  if (q.type === "status") return asList(v).map((x) => STATUS_LABEL[x] || x).join(", ");
  if (q.options) return asList(v).map((x) => q.options!.find((o) => o.v === x)?.label || x).join(", ");
  return String(v ?? "");
}

// 맨 끝에서 등록(STATUS_LABEL 등 let 선언 뒤) — 이미 다른 언어가 골라져 있으면 바로 바꿔 끼운다
_registerRulesSwitch((l, d) => {
  if (l === "ko") { RULES = RULES_KO; PETITION = PETITION_KO; }
  else {
    if (!cache[l]) cache[l] = { r: localize(RULES_KO, d), p: localize(PETITION_KO, d) };
    RULES = cache[l]!.r; PETITION = cache[l]!.p;
  }
  STATUS_LABEL = Object.fromEntries(RULES.status_options.map((o) => [o.v, o.label]));
  EDU_STATUS_LABEL = Object.fromEntries(RULES.edu_status_options.map((o) => [o.v, o.label]));
});
