// LAW-SABEOM-1201 — 반성문·탄원서·서류목록 조립(규칙 + 기본 서식). AI 문장 정리는 없다(ai-hook.ts 자리만).
// 원칙: 입력하지 않은 날짜·가족관계·조치·처분 결과를 만들어 쓰지 않는다. 완료 문장은 조치 상태가 완료일 때만.
import { RULES, PETITION, type PrepState, buildChecklist, selectedCases, TIER_LABEL, optLabel, isSet } from "./rules";
import { type Block, type Doc, NEEDS_WRITER, NEEDS_TRANSLATION, isForeign, todayKo, dateKo } from "./doc-model";

const lines = (t: unknown) => String(t || "").split(/\n+/).map((x) => x.trim()).filter(Boolean);
const mark = (t: string) => (isForeign(t) ? `${NEEDS_TRANSLATION} ${t}` : t);
const paras = (t: unknown, id?: string): Block[] => lines(t).map((x, i) => ({ t: "p", text: mark(x), id: id ? `${id}.${i}` : undefined }));

// ── 조치 상태 → 문장 (done_ev·done_noev = 완료) ───────────────────────────────
type Ph = { done: string; partial?: string; ongoing?: string; planned?: string };
const MEASURES: Record<string, Ph> = {
  co_dispatch_excluded: { done: "회사차 배차에서 제외되었습니다.", partial: "회사차 배차에서 일부 제외되었습니다.", ongoing: "회사차 배차 제외 절차가 진행 중입니다.", planned: "회사차 배차에서 제외될 예정입니다." },
  co_key_returned: { done: "회사차 열쇠를 반납하였습니다.", partial: "회사차 열쇠를 일부 반납하였습니다.", ongoing: "회사차 열쇠 반납을 진행하고 있습니다.", planned: "회사차 열쇠를 반납할 예정입니다." },
  co_job_changed: { done: "운전하지 않는 업무로 바뀌었습니다.", partial: "운전 업무가 일부 줄었습니다.", ongoing: "운전하지 않는 업무로 바꾸는 절차가 진행 중입니다.", planned: "운전하지 않는 업무로 바뀔 예정입니다." },
  driving_duty: { done: "업무상 운전을 그만두었습니다.", partial: "업무상 운전을 일부 줄였습니다.", ongoing: "업무상 운전을 그만두는 절차가 진행 중입니다.", planned: "업무상 운전을 그만둘 예정입니다." },
  traffic_edu: { done: "교통안전교육·상담을 받았습니다.", partial: "교통안전교육·상담을 일부 받았습니다.", ongoing: "교통안전교육·상담을 받고 있습니다.", planned: "교통안전교육·상담을 받을 예정입니다." },
  counseling: { done: "상담·교육을 받았습니다.", partial: "상담·교육을 일부 받았습니다.", ongoing: "상담·교육을 받고 있습니다.", planned: "상담·교육을 받을 예정입니다." },
  conflict_env: { done: "갈등이 반복되던 환경을 바꾸었습니다.", partial: "갈등이 반복되던 환경을 일부 바꾸었습니다.", ongoing: "갈등이 반복되던 환경을 바꾸고 있습니다.", planned: "갈등이 반복되던 환경을 바꿀 예정입니다." },
  orders_compliance: { done: "받은 명령을 지키고 있습니다.", partial: "받은 명령의 일부를 이행하였습니다.", ongoing: "받은 명령을 이행하고 있습니다." },
  treatment_edu: { done: "교육·치료 프로그램을 이수하였습니다.", partial: "교육·치료 프로그램을 일부 이수하였습니다.", ongoing: "교육·치료 프로그램을 받고 있습니다.", planned: "교육·치료 프로그램을 받을 예정입니다." },
  files_deleted: { done: "촬영물·파일을 삭제하고 기기를 정리하였습니다.", partial: "촬영물·파일을 일부 삭제하였습니다.", ongoing: "촬영물·파일 삭제와 기기 정리를 진행하고 있습니다.", planned: "촬영물·파일을 삭제하고 기기를 정리할 예정입니다." },
  access_revoked: { done: "업무상 접근 권한이 회수되었습니다.", partial: "업무상 접근 권한이 일부 회수되었습니다.", ongoing: "업무상 접근 권한 회수가 진행 중입니다.", planned: "업무상 접근 권한이 회수될 예정입니다." },
  account_stopped: { done: "문제가 된 계좌·카드·계정 사용을 중단하였습니다.", partial: "문제가 된 계좌·카드·계정 일부의 사용을 중단하였습니다.", ongoing: "문제가 된 계좌·카드·계정 해지를 진행하고 있습니다.", planned: "문제가 된 계좌·카드·계정을 해지할 예정입니다." },
  johns_school: { done: "재범방지교육을 이수하였습니다.", partial: "재범방지교육을 일부 이수하였습니다.", ongoing: "재범방지교육을 받고 있습니다.", planned: "재범방지교육을 받을 예정입니다." },
  biz_closed: { done: "영업·알선을 그만두었습니다.", partial: "영업·알선을 일부 정리하였습니다.", ongoing: "영업·알선을 정리하고 있습니다.", planned: "영업·알선을 정리할 예정입니다." },
  treatment: { done: "치료·상담을 받았습니다.", partial: "치료·상담을 일부 받았습니다.", ongoing: "치료·상담을 받고 있습니다.", planned: "치료·상담을 받을 예정입니다." },
  trigger_env: { done: "다시 하게 만드는 환경(사람·장소·앱)을 정리하였습니다.", partial: "다시 하게 만드는 환경을 일부 정리하였습니다.", ongoing: "다시 하게 만드는 환경을 정리하고 있습니다.", planned: "다시 하게 만드는 환경을 정리할 예정입니다." },
  site_closed: { done: "도박장·사이트 운영을 중단하였습니다.", partial: "운영을 일부 중단하였습니다.", ongoing: "운영 중단을 진행하고 있습니다.", planned: "운영을 중단할 예정입니다." },
};
const RECOVERY: Record<string, Ph> = {
  deposit: { done: "법원에 공탁하였습니다.", partial: "법원에 일부 공탁하였습니다.", ongoing: "법원 공탁 절차를 진행하고 있습니다.", planned: "법원에 공탁할 예정입니다." },
  returned: { done: "피해를 입힌 금액·물건을 반환·변제하였습니다.", partial: "피해를 입힌 금액·물건 일부를 반환·변제하였습니다.", ongoing: "반환·변제를 진행하고 있습니다.", planned: "반환·변제할 예정입니다." },
  biz_damage: { done: "업무 피해를 배상하였습니다.", partial: "업무 피해 일부를 배상하였습니다.", ongoing: "업무 피해 배상을 진행하고 있습니다.", planned: "업무 피해를 배상할 예정입니다." },
  post_deleted: { done: "문제가 된 게시물을 삭제하였습니다.", partial: "문제가 된 게시물 일부를 삭제하였습니다.", ongoing: "문제가 된 게시물 삭제를 진행하고 있습니다.", planned: "문제가 된 게시물을 삭제할 예정입니다." },
  docs_corrected: { done: "잘못된 서류를 정정·재제출하였습니다.", partial: "잘못된 서류 일부를 정정하였습니다.", ongoing: "잘못된 서류 정정을 진행하고 있습니다.", planned: "잘못된 서류를 정정할 예정입니다." },
  viol_corrected: { done: "위반 상태를 멈추고 바로잡았습니다.", partial: "위반 상태를 일부 바로잡았습니다.", ongoing: "위반 상태를 바로잡는 절차를 진행하고 있습니다.", planned: "위반 상태를 바로잡을 예정입니다." },
};
type Bucket = { done: string[]; planned: string[] };
function statusInto(map: Record<string, Ph>, a: Record<string, unknown>, asked: Set<string>, into: Bucket) {
  for (const [q, ph] of Object.entries(map)) {
    if (!asked.has(q)) continue;
    const v = String(a[q] || "");
    if (v === "done_ev" || v === "done_noev") into.done.push(ph.done);
    else if (v === "partial" && ph.partial) into.done.push(ph.partial);
    else if (v === "ongoing" && ph.ongoing) into.done.push(ph.ongoing);
    else if (v === "planned" && ph.planned) into.planned.push(ph.planned);
  }
}

/** 필요서류 폼에서 실제로 물은 질문만(선택한 사건의 질문) — 다른 사건 답이 섞이지 않게 */
function askedSet(p: PrepState): Set<string> {
  const s = new Set<string>();
  for (const c of selectedCases(p)) {
    for (const g of c.groups || []) for (const q of RULES.groups[g] || []) s.add(q);
    for (const q of c.extra_q || []) s.add(q);
  }
  return s;
}

export function autoMeasures(p: PrepState) {
  const a = p.answers;
  const asked = askedSet(p);
  const recovery: Bucket = { done: [], planned: [] };
  const prevention: Bucket = { done: [], planned: [] };
  // 차량 처분 — 매매계약만이면 '매각 완료'라고 쓰지 않는다(완료 기준 1)
  if (asked.has("veh_sale")) {
    const s = String(a.veh_sale || "");
    if (s === "transferred") prevention.done.push("사건 당시 운전한 제 차량을 매각하여 이전등록과 인도를 마쳤습니다.");
    else if (s === "contract") {
      const d = dateKo(a.veh_transfer_date);
      prevention.done.push("사건 당시 운전한 제 차량에 대해 매매계약을 체결하였습니다.");
      prevention.planned.push(d ? `차량의 인도와 이전등록은 아직 끝나지 않았으며, ${d}에 마칠 예정입니다.` : "차량의 인도와 이전등록은 아직 끝나지 않았으며, 마치는 대로 관련 자료를 제출하겠습니다.");
    } else if (s === "plan") prevention.planned.push("사건 당시 운전한 제 차량을 매각할 계획입니다.");
  }
  statusInto(MEASURES, a, asked, prevention);
  if (asked.has("commute") && Array.isArray(a.commute) && a.commute.length) {
    const L: Record<string, string> = { shuttle: "통근버스", transit: "대중교통", taxi: "택시", carpool: "동료 차 동승", walk: "걷기·자전거", other: "그 밖의 방법" };
    const list = (a.commute as string[]).map((x) => L[x] || x).join(", ");
    prevention.done.push(`지금은 운전하지 않고 ${list}${josaRo(list)} 출퇴근하고 있습니다.`);
  }
  if (asked.has("license_status")) {
    if (a.license_status === "revoked") prevention.done.push("현재 운전면허는 취소된 상태입니다.");
    if (a.license_status === "suspended") prevention.done.push("현재 운전면허는 정지된 상태입니다.");
  }
  if (asked.has("settlement")) {
    if (a.settlement === "done" || a.settlement === "done_nodoc") recovery.done.push("피해자와 합의하였습니다.");
    if (a.settlement === "talking") recovery.done.push("피해자와 합의를 위해 협의하고 있습니다.");
  }
  if (asked.has("insurance_paid")) {
    if (a.insurance_paid === "full") recovery.done.push("보험을 통해 피해 배상금이 지급되었습니다.");
    if (a.insurance_paid === "partial") recovery.done.push("보험금 일부가 지급되었고, 나머지는 아직 지급되지 않았습니다.");
    if (a.insurance_paid === "pending") recovery.done.push("보험 접수를 하였으나 보험금은 아직 지급되지 않았습니다.");
  }
  statusInto(RECOVERY, a, asked, recovery);
  if (asked.has("remaining") && a.remaining === "some") recovery.planned.push(isSet(a.repay_plan) ? "아직 갚지 못한 금액이 남아 있으며, 아래 계획에 따라 갚겠습니다." : "아직 갚지 못한 금액이 남아 있습니다.");
  return { recovery, prevention };
}
function josaRo(w: string) {
  const c = w.charCodeAt(w.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return "(으)로";
  const jong = (c - 0xac00) % 28;
  return jong === 0 || jong === 8 ? "로" : "으로";
}

// ── 반성문 ───────────────────────────────────────────────────────────────────
export type StatementInput = {
  office: string; name: string; nationality: string; birth: string; stayStatus: string; phone: string;
  mode: "normal" | "facts_only" | "review_later";
  jFacts: string; s1: string; s2: string; s3: string; s4: string; s5: string; s6: string;
  writtenDate: string; final: boolean;
  /** LAW-UPLOAD-1201: 판결문·결정서에서 불러와 사용자가 '맞음/고침'으로 확인한 항목만(원문은 저장하지 않음) */
  jMeta?: JMeta;
};
export type JMeta = { docType?: string; caseNo?: string; court?: string; date?: string; charge?: string; order?: string; final?: string };
/** 신분증에서 불러온 값 중 이 화면 메모리에만 두는 것(저장·전송 안 함) */
export type IdExtra = { arcNo?: string; passportNo?: string; sex?: string; stayPeriod?: string };
const J_ROWS: [keyof JMeta, string][] = [["docType", "문서 종류"], ["caseNo", "사건번호"], ["court", "법원·기관"], ["date", "선고(결정·처분)일"], ["charge", "죄명"], ["order", "주문(형량·처분)"], ["final", "확정 여부"]];
export const hasJMeta = (j?: JMeta) => !!j && Object.values(j).some((v) => !!String(v || "").trim());
export const STAGE_LABEL: Record<string, string> = { police: "경찰 조사", prosecution: "검찰 단계의 절차", trial: "재판", final: "", unknown: "" };

export function needsFactMode(p: PrepState) {
  const st = String(p.answers.stage || "");
  const d = String(p.answers.dispute || "");
  return ["police", "prosecution", "trial"].includes(st) || ["partial", "all"].includes(d);
}

/** 필요서류 폼 입력을 반성문 칸으로 옮긴다(다시 묻지 않음 — 확인·수정만) */
export function statementFromPrep(p: PrepState): StatementInput {
  const a = p.answers;
  const stay = p.needs
    .map((n) => {
      const need = RULES.stay_needs.find((x) => x.id === n);
      const v = p.needAnswers[n] || {};
      const parts = [v.who && `${v.who}`, v.what && `${v.what}`, v.freq && `빈도: ${v.freq}`, v.if_leave && `제가 출국하면: ${v.if_leave}`, v.alt_person && `대신할 사람: ${v.alt_person}`].filter(Boolean);
      return parts.length ? `[${need?.label || n}] ${parts.join(" / ")}` : "";
    })
    .filter(Boolean)
    .join("\n");
  return {
    office: "", name: "", nationality: "", birth: "", stayStatus: String(a.stay_status || ""), phone: "",
    mode: needsFactMode(p) ? "facts_only" : "normal",
    jFacts: "",
    s1: String(a.facts_admitted || ""),
    s2: "",
    s3: [a.recovery_detail, a.correction_detail].filter(isSet).join("\n"),
    s4: [a.prevention_detail, a.conflict_env_detail, a.trigger_env_detail, a.fam_car_measure, a.repeat_new_measures].filter(isSet).join("\n"),
    s5: [a.plan_detail, a.repay_plan].filter(isSet).join("\n"),
    s6: stay,
    writtenDate: "", final: false,
  };
}

export function composeStatement(p: PrepState, s: StatementInput, x: IdExtra = {}): Doc {
  const a = p.answers;
  const B: Block[] = [];
  const dispute = String(a.dispute || "none");
  const stage = String(a.stage || "");
  const draft = !s.final || s.mode === "review_later";
  B.push({ t: "title", text: "반 성 문" });
  B.push({ t: "to", text: `${s.office.trim() || "관할 출입국·외국인관서장"} 귀하` });
  B.push({ t: "h", text: "본인 정보" });
  B.push({ t: "kv", k: "성명", v: s.name || NEEDS_WRITER });
  B.push({ t: "kv", k: "국적", v: s.nationality || NEEDS_WRITER });
  B.push({ t: "kv", k: "생년월일", v: s.birth || NEEDS_WRITER });
  if (x.sex) B.push({ t: "kv", k: "성별", v: x.sex });
  B.push({ t: "kv", k: "체류자격", v: s.stayStatus || NEEDS_WRITER });
  if (x.stayPeriod) B.push({ t: "kv", k: "체류기간", v: x.stayPeriod });
  B.push({ t: "kv", k: "외국인등록번호", v: x.arcNo || "(제출 전 직접 기입)" });
  if (x.passportNo) B.push({ t: "kv", k: "여권번호", v: x.passportNo });
  if (s.phone) B.push({ t: "kv", k: "연락처", v: s.phone });

  // 판결·처분 정보(불러와 확인한 것만) — 고정 표, AI 에 보내지 않는다
  const hasJ = hasJMeta(s.jMeta);
  if (hasJ) {
    B.push({ t: "h", text: "판결·처분 정보" });
    for (const [k, l] of J_ROWS) { const v = String(s.jMeta?.[k] || "").trim(); if (v) B.push({ t: "kv", k: l, v: v.replace(/\n+/g, " ") }); }
  }

  // 확인한 사건 경과
  B.push({ t: "h", text: "확인한 사건 경과" });
  if (s.mode === "review_later") {
    B.push({ t: "p", text: "〔사실관계를 정리한 뒤 작성합니다〕" });
  } else {
    if (s.mode === "facts_only") {
      const st = STAGE_LABEL[stage];
      B.push({ t: "p", text: st ? `이 사건은 현재 ${st} 중이므로, 아래에는 제가 직접 확인한 사실만 적습니다.` : "아래에는 제가 직접 확인한 사실만 적습니다." });
    }
    if (s.jFacts.trim()) {
      // 판결에서 인정된 사실 — 본인이 인정한 사실과 주체를 나눈다(아래 '제가 직접 확인한 사실')
      B.push({ t: "p", text: "판결(처분)서에서 인정된 사실은 다음과 같습니다." });
      B.push(...paras(s.jFacts, "jf"));
      B.push({ t: "p", text: "제가 직접 확인한 사실은 다음과 같습니다." });
    }
    const f = paras(s.s1, "s1");
    B.push(...(f.length ? f : [{ t: "p" as const, text: NEEDS_WRITER }]));
    if (s.mode === "facts_only" && ["partial", "all"].includes(dispute) && isSet(a.facts_disputed))
      B.push({ t: "p", text: `다음 부분은 제 기억과 달라 확인하고 있습니다: ${mark(lines(a.facts_disputed).join(" "))}` });
  }

  // 피해·위험 인식 — 인정 문장은 사실을 인정한(다툼 없음) 경우에만 자동으로 넣는다(완료 기준 4)
  const s2 = paras(s.s2, "s2");
  if (s.mode === "review_later") {
    B.push({ t: "h", text: "피해·위험에 대한 인식" });
    B.push({ t: "p", text: "〔사실관계를 정리한 뒤 작성합니다〕" });
  } else if (s2.length || (s.mode === "normal" && dispute === "none")) {
    B.push({ t: "h", text: "피해·위험에 대한 인식" });
    B.push(...s2);
    if (s.mode === "normal" && dispute === "none" && !s2.length)
      B.push({ t: "p", text: "저의 행동으로 피해를 입은 분과 주변 사람들에게 걱정을 끼친 점을 깊이 반성하고 있습니다." });
  }

  const m = autoMeasures(p);
  const rec = [...m.recovery.done.map((t) => ({ t: "p" as const, text: t })), ...paras(s.s3, "s3")];
  if (rec.length) { B.push({ t: "h", text: "피해 회복·시정을 위해 한 일" }); B.push(...rec); }
  const prev = [...m.prevention.done.map((t) => ({ t: "p" as const, text: t })), ...paras(s.s4, "s4")];
  B.push({ t: "h", text: "실제로 시행한 재발방지 조치" });
  B.push(...(prev.length ? prev : [{ t: "p" as const, text: NEEDS_WRITER }]));
  const plan = [...m.prevention.planned, ...m.recovery.planned].map((t) => ({ t: "p" as const, text: t }));
  const plan2 = [...plan, ...paras(s.s5, "s5")];
  if (plan2.length) { B.push({ t: "h", text: "앞으로의 계획" }); B.push(...plan2); }

  B.push({ t: "h", text: "체류 유지 요청" });
  B.push(...paras(s.s6, "s6"));
  B.push({ t: "p", text: "위와 같은 사정을 살펴 주시기를 간곡히 부탁드립니다." });
  B.push({ t: "sign", lines: [`작성일: ${s.writtenDate.trim() || todayKo()}`, `작성자: ${s.name || "                "}   (서명)`] });
  return { kind: "statement", title: "반성문", draft, blocks: B, fileBase: "반성문" };
}

// ── 탄원서 ───────────────────────────────────────────────────────────────────
export type Fact = { text: string; source: "seen" | "record" | "heard" };
export type PetDraft = { writerName: string; writerPhone: string; office: string; writtenDate: string; answers: Record<string, unknown> };
const REL_KEYS = ["live_together", "life_together", "work_period", "duty", "contact_freq"];
const FACT_KEYS = ["support", "hospital_freq", "care_support", "childcare_share", "measure_dates", "company_records"];
const IMPACT_KEYS = ["alt_guardian", "daily_change", "living_cost", "alt_family", "work_impact", "ongoing_support"];

export function composePetition(role: string, sharedName: string, d: PetDraft, final: boolean): Doc {
  const R = PETITION.roles.find((r) => r.id === role);
  const qs = [...PETITION.common, ...(R?.questions || [])];
  const label = (id: string) => { const q = qs.find((x) => x.id === id); return q?.doc || q?.label || id; };
  const val = (id: string) => {
    const q = qs.find((x) => x.id === id);
    const v = d.answers[id];
    if (q?.options) return q.options.find((o) => o.v === v)?.label || "";
    return String(v ?? "").trim();
  };
  const facts: Fact[] = ["changes", "seen_measures", "accompanied"].flatMap((k) => (Array.isArray(d.answers[k]) ? (d.answers[k] as Fact[]) : [])).filter((f) => f && f.text && f.text.trim());
  const B: Block[] = [];
  B.push({ t: "title", text: "탄 원 서" });
  B.push({ t: "to", text: `${d.office.trim() || "관할 출입국·외국인관서장"} 귀하` });
  B.push({ t: "kv", k: "탄원인", v: d.writerName || NEEDS_WRITER });
  if (d.writerPhone) B.push({ t: "kv", k: "연락처", v: d.writerPhone });
  B.push({ t: "kv", k: "신청인", v: sharedName });

  B.push({ t: "h", text: "1. 신청인과의 관계" });
  const rel = val("relation");
  B.push({ t: "p", text: rel ? mark(`저는 신청인 ${sharedName}의 ${rel}입니다.`) : NEEDS_WRITER });
  for (const k of ["known_period", "meet_freq", ...REL_KEYS]) { const v = val(k); if (v) B.push({ t: "p", text: mark(`${label(k)}: ${v}`) }); }

  B.push({ t: "h", text: "2. 제가 직접 확인한 사실" });
  const direct = facts.filter((f) => f.source !== "heard");
  for (const f of direct) B.push({ t: "p", text: mark(`· ${f.text.trim()} (${f.source === "seen" ? "직접 봄" : "기록으로 확인"})`) });
  for (const k of FACT_KEYS) { const v = val(k); if (v) B.push({ t: "p", text: mark(`${label(k)}: ${v}`) }); }
  if (!direct.length && !FACT_KEYS.some((k) => val(k))) B.push({ t: "p", text: NEEDS_WRITER });
  const heard = facts.filter((f) => f.source === "heard");
  if (heard.length) {
    B.push({ t: "p", text: "아래는 제가 직접 보지 못하고 전해 들은 내용입니다." });
    for (const f of heard) B.push({ t: "p", text: mark(`· ${f.text.trim()} (전해 들음)`) });
  }

  B.push({ t: "h", text: "3. 신청인이 출국하면 생기는 영향" });
  const imp = [val("leave_impact"), ...IMPACT_KEYS.map((k) => (val(k) ? `${label(k)}: ${val(k)}` : ""))].filter(Boolean);
  B.push(...(imp.length ? imp.map((t) => ({ t: "p" as const, text: mark(t) })) : [{ t: "p" as const, text: NEEDS_WRITER }]));

  B.push({ t: "h", text: "4. 출입국에 드리는 부탁" });
  B.push(...(val("request") ? paras(val("request")) : [{ t: "p" as const, text: "위 사정을 살펴 신청인에 대한 결정을 하실 때 참고해 주시기를 부탁드립니다." }]));
  B.push({ t: "sign", lines: [`작성일: ${d.writtenDate.trim() || todayKo()}`, `탄원인: ${d.writerName || "                "}   (서명)`, rel ? `신청인과의 관계: ${rel}` : "신청인과의 관계:"] });
  return { kind: "petition", title: "탄원서", draft: !final, blocks: B, fileBase: "탄원서" };
}

// ── 필요서류 결과 ────────────────────────────────────────────────────────────
export function composeChecklist(p: PrepState): Doc {
  const B: Block[] = [{ t: "title", text: "사범심사 준비 서류 목록" }];
  B.push({ t: "note", text: "관할 출입국이 요청한 서류를 우선 확인하세요. 이 목록은 입력한 내용으로 만든 준비 안내이며 결과를 약속하지 않습니다." });
  const cases = selectedCases(p).map((c) => c.label);
  if (cases.length) B.push({ t: "kv", k: "선택한 사건 유형", v: cases.join(", ") + " (공식 죄명이 아닐 수 있음)" });
  for (const sec of buildChecklist(p)) {
    if (!sec.rows.length) continue;
    B.push({ t: "h", text: sec.title });
    for (const r of sec.rows) {
      const parts = [`□ ${r.name}  [${TIER_LABEL[r.tier]} · ${r.status}]`, `입증할 사실: ${r.proves}`, `발급·확보 방법: ${r.how}`];
      if (r.alt) parts.push(`대체자료: ${r.alt}`);
      if (r.use) parts.push(`활용: ${r.use}`);
      B.push({ t: "p", text: parts.join("\n") });
    }
  }
  if (p.situation === "disposition") {
    B.splice(2, 0, { t: "note", text: `처분서: ${optLabel("disp_name", p.answers.disp_name) || "(이름 미입력)"} · 받은 날 ${dateKo(p.answers.disp_received) || "(미입력)"} · 적힌 기한 ${dateKo(p.answers.disp_deadline) || "(미입력)"} — 입력한 값이므로 처분서 원본과 꼭 대조하세요.` });
  }
  return { kind: "checklist", title: "사범심사 준비 서류 목록", draft: false, blocks: B, fileBase: "사범심사_준비서류" };
}
