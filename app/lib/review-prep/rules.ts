// LAW-SABEOM-1201 — 규칙 엔진(질문 분기·필요서류 추천). AI 없이 규칙만으로 동작한다.
// 데이터 원고: content/review-prep/rules.yaml · petition.yaml → 생성물 app/data/review-prep-rules.generated.json
import DATA from "../../data/review-prep-rules.generated.json";

export type Opt = { v: string; label: string };
export type Question = { label: string; type: "single" | "multi" | "text" | "longtext" | "date" | "status" | "yesno" | "facts"; help?: string; ph?: string; options?: Opt[]; when?: Cond };
export type Cond = { q?: string; in?: string[]; set?: boolean; offense?: string; situation?: string[]; all?: Cond[]; any?: Cond[]; not?: Cond };
export type DocDef = { name: string; proves: string; how: string; alt?: string };
export type DocRule = { doc: string; tier: "core" | "support"; when?: Cond; status_q?: string; use?: string; pending?: string };
export type CaseDef = { id: string; no?: number; category?: string; label: string; groups?: string[]; extra_q?: string[]; extra_docs?: DocRule[]; no_victim_contact?: boolean };
export type StayNeed = { id: string; label: string; docs: string[] };
export type PetQ = { id: string; label: string; doc?: string; type: string; help?: string; ph?: string; required?: boolean; options?: Opt[] };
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
};
type Petition = { source_options: Opt[]; common: PetQ[]; roles: PetRole[]; victim_warning: string };

export const RULES = (DATA as unknown as { rules: Rules }).rules;
export const PETITION = (DATA as unknown as { petition: Petition }).petition;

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
  docStatus: Record<string, string>;
  updatedAt?: string;
};

export const emptyPrep = (): PrepState => ({ v: 1, answers: {}, offenses: [], immig: [], needs: [], needAnswers: {}, docStatus: {} });

export const STATUS_LABEL: Record<string, string> = Object.fromEntries(RULES.status_options.map((o) => [o.v, o.label]));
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

export function evalCond(c: Cond | undefined, s: PrepState): boolean {
  if (!c) return true;
  if (c.all && !c.all.every((x) => evalCond(x, s))) return false;
  if (c.any && !c.any.some((x) => evalCond(x, s))) return false;
  if (c.not && evalCond(c.not, s)) return false;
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

export const needsVictimWarning = (s: PrepState) => selectedCases(s).some((c) => c.no_victim_contact);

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
};
export type Section = { id: string; title: string; rows: Row[] };

const DEFAULT_STATUS = "준비 필요";

function makeRow(r: DocRule, s: PrepState, scope: string): Row | null {
  const d = RULES.docs[r.doc];
  if (!d) return null;
  const key = `${scope}:${r.doc}:${r.tier}`;
  let statusV: string | undefined = s.docStatus[key];
  if (!statusV && r.status_q) {
    const a = s.answers[r.status_q];
    if (typeof a === "string" && STATUS_LABEL[a]) statusV = a;
  }
  let status = statusV ? STATUS_LABEL[statusV] || statusV : DEFAULT_STATUS;
  if (!statusV && r.pending) status = `예정 — ${r.pending}`;
  return { key, doc: r.doc, name: d.name, proves: d.proves, how: d.how, alt: d.alt || "", tier: r.tier, status, statusV, use: r.use };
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
      title: "통지서에서 요구한 자료",
      rows: notice.map((n, i) => {
        const key = `notice:${i}`;
        const sv = s.docStatus[key];
        return { key, doc: "notice", name: n, proves: "통지서에 적힌 요청 자료", how: "통지서에 적힌 방법·기한 그대로", alt: "", tier: "notice" as const, status: sv ? STATUS_LABEL[sv] : DEFAULT_STATUS, statusV: sv };
      }),
    });

  const common: Row[] = [];
  const seen = new Set<string>();
  for (const r of RULES.common_docs) {
    if (!evalCond(r.when, s)) continue;
    const row = makeRow(r, s, "common");
    if (row && !seen.has(r.doc)) { seen.add(r.doc); common.push(row); }
  }
  for (const n of RULES.stay_needs) {
    if (!s.needs.includes(n.id)) continue;
    for (const d of n.docs) {
      if (seen.has(d)) continue;
      seen.add(d);
      const row = makeRow({ doc: d, tier: "core" }, s, "common");
      if (row) common.push({ ...row, use: `체류 사정(${n.label}) 소명` });
    }
  }
  out.push({ id: "common", title: "공통 서류", rows: sortTier(common) });

  for (const c of selectedCases(s)) {
    const rules = [...(c.groups || []).flatMap((g) => RULES.doc_sets[g] || []), ...(c.extra_docs || [])];
    const rows: Row[] = [];
    const k = new Set<string>();
    for (const r of rules) {
      if (!evalCond(r.when, s)) continue;
      if (seen.has(r.doc) && r.doc === "immig_fact_cert") continue; // 공통에 이미 있는 것은 사건 칸에서 1번만
      const id = `${r.doc}:${r.tier}`;
      if (k.has(r.doc)) continue;
      k.add(r.doc);
      const row = makeRow(r, s, c.id);
      if (row) rows.push(row);
      void id;
    }
    out.push({ id: c.id, title: c.no ? `사건별 — ${c.label}` : `출입국·체류 위반 — ${c.label}`, rows: sortTier(rows) });
  }
  if (s.offenses.includes("unknown_name"))
    out.push({ id: "unknown_name", title: "사건 이름을 모르는 경우", rows: [{ key: "unknown_name:case_status_note", doc: "case_status_note", name: "받은 서류(출석요구서·통지서·문자) 전부", proves: "어떤 사건으로 조사·재판을 받는지", how: "받은 그대로 모아 상담 때 함께 확인", alt: "", tier: "core", status: DEFAULT_STATUS }] });
  if (s.offenses.includes("other") && (s.otherText || "").trim())
    out.push({ id: "other", title: `그 밖의 사건 — ${s.otherText}`, rows: [{ key: "other:note", doc: "case_status_note", name: "사건 관련 받은 서류와 경위 메모", proves: "사건 내용과 진행 상황", how: "받은 서류를 모으고 날짜순으로 정리", alt: "", tier: "core", status: DEFAULT_STATUS }] });
  return out;
}
function sortTier(rows: Row[]): Row[] {
  const o = { notice: 0, core: 1, support: 2 } as const;
  return [...rows].sort((a, b) => o[a.tier] - o[b.tier]);
}
export const TIER_LABEL = { notice: "통지서에서 요구한 자료", core: "사건 설명에 우선 준비", support: "해당 시 보강" } as const;

export function optLabel(qid: string, v: unknown): string {
  const q = RULES.questions[qid];
  if (!q) return String(v ?? "");
  if (q.type === "status") return asList(v).map((x) => STATUS_LABEL[x] || x).join(", ");
  if (q.options) return asList(v).map((x) => q.options!.find((o) => o.v === x)?.label || x).join(", ");
  return String(v ?? "");
}
