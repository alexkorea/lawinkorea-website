// LAW-JURIS-1201 C·D — '서류 먼저 올리기'(1단계)에서 사용자가 확인한 값만 필요서류 답(PrepState)에 넣는다.
//  · 저장되는 것: 확인한 답, 올린 서류 '종류' 이름(보유 체크용), 관할 관서 id·지역(시·도~구, 번지 없음), 판결 요지(가림 처리).
//  · 저장하지 않는 것: 파일, 추출 원문, 등록번호·여권번호(화면 메모리만), 번지까지의 주소.
//  · 서류에서 채운 답은 fromDoc 에 표시 → 화면에 '서류에서 읽음 — 확인해 주세요', 사용자가 확인하거나 고치면 지운다.
import type { PrepState } from "./rules";
import type { DocKind } from "./upload/classify";
import { KIND_DOCS, KIND_LABEL } from "./upload/classify";
import { N_ } from "./i18n";

export type IntakeOut = {
  kinds: DocKind[];
  /** 신분증 묶음에서 확인한 값(nameEn·nameKo·nationality·birth·sex·arcNo·passportNo·stayStatus·stayPeriod) */
  id: Record<string, string>;
  /** 등록증 뒷면·직접 입력 주소에서 확인한 지역과 관할 관서 */
  area?: string;
  officeId?: string;
  /** 판결문 확인 값(docType·caseNo·court·date·charge·order·final·facts) */
  judgment: Record<string, string>;
  /** 질문 답 후보(질문 id, 또는 _situation·_edu·_edu_name·_edu_date·_need) */
  answers: Record<string, string>;
  /** 어느 서류에서 읽었는지(답 id → 서류 이름) */
  src: Record<string, string>;
};
export type Intake = {
  held?: Record<string, string>; // 서류 id → 올린 서류 종류 이름
  fromDoc?: Record<string, string>; // 답 id → 서류 이름(확인 전)
  profile?: { name?: string; nationality?: string; birth?: string; stayStatus?: string };
  officeId?: string;
  area?: string;
  edu?: { status?: string; name?: string; date?: string; src?: string };
  jMeta?: Record<string, string>;
  jFacts?: string;
};
type P = PrepState & { intake?: Intake };

const isoFromKo = (s: string) => { const m = /(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(s); return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : ""; };
const EDU_KINDS = ["court", "pros", "license", "voluntary"];

export function applyIntakeToPrep(p0: PrepState, o: IntakeOut): PrepState {
  const p = { ...(p0 as P) };
  const it: Intake = { ...(p.intake || {}) };
  const answers = { ...p.answers };
  const fromDoc = { ...(it.fromDoc || {}) };
  const held = { ...(it.held || {}) };
  for (const k of o.kinds) for (const d of KIND_DOCS[k] || []) held[d] = KIND_LABEL[k];
  // 등록원부는 기록(이전·말소)에 따라 보유 서류가 다르다
  if (o.kinds.includes("car_register")) { if (o.answers.veh_sale === "scrapped") held.car_scrap_proof = KIND_LABEL.car_register; else if (o.answers.veh_sale === "transferred") held.car_transfer_proof = KIND_LABEL.car_register; }
  const setA = (id: string, v: string, src: string) => { if (!v) return; answers[id] = v; fromDoc[id] = src; };
  for (const [k, v] of Object.entries(o.answers)) {
    const src = o.src[k] || N_("올린 서류");
    if (k === "_situation") { p.situation = v; fromDoc._situation = src; continue; }
    if (k === "_need") { if (!p.needs.includes(v)) p.needs = [...p.needs, v]; if (v === "child" && !(p.children || []).length) p.children = [{}]; fromDoc[`_need:${v}`] = src; continue; }
    if (k === "_edu" || k === "_edu_name" || k === "_edu_date") continue;
    // 상태는 문서가 증명하는 단계까지만 — 이미 더 나아간 답(이전 완료 등)을 계약 단계로 되돌리지 않는다
    if (k === "veh_sale" && v === "contract" && ["transferred", "scrapped"].includes(String(answers.veh_sale || ""))) continue;
    setA(k, v, src);
  }
  // 판결문 → 형사절차 결과(주문에서), 날짜
  if (o.answers._edu) {
    it.edu = { status: o.answers._edu, name: o.answers._edu_name, date: o.answers._edu_date, src: o.src._edu };
    const basis = String(answers.edu_basis || "");
    if (EDU_KINDS.includes(basis)) {
      const cur = String(answers[`edu_${basis}_status`] || "");
      // 예약 확인은 이미 '이수'로 고른 답을 덮지 않는다
      if (!(o.answers._edu === "reserved" && cur.startsWith("done"))) setA(`edu_${basis}_status`, o.answers._edu, it.edu.src || N_("교육 서류"));
      if (o.answers._edu_name) setA(`edu_${basis}_name`, o.answers._edu_name, it.edu.src || N_("교육 서류"));
      if (o.answers._edu_date) setA(`edu_${basis}_date`, o.answers._edu_date, it.edu.src || N_("교육 서류"));
    }
  }
  const id = o.id;
  const name = id.nameKo && id.nameEn ? `${id.nameKo}(${id.nameEn})` : id.nameKo || id.nameEn;
  if (name || id.nationality || id.birth || id.stayStatus) it.profile = { ...(it.profile || {}), ...(name ? { name } : {}), ...(id.nationality ? { nationality: id.nationality } : {}), ...(id.birth ? { birth: id.birth } : {}), ...(id.stayStatus ? { stayStatus: id.stayStatus } : {}) };
  if (id.stayStatus) setA("stay_status", id.stayStatus, N_("외국인등록증"));
  if (id.stayPeriod) { const end = isoFromKo(id.stayPeriod.split("~").pop() || ""); if (end) setA("stay_expiry", end, N_("외국인등록증")); }
  if (o.officeId) { it.officeId = o.officeId; it.area = o.area; fromDoc._office = o.src._office || N_("외국인등록증 뒷면"); }
  if (Object.keys(o.judgment).length) {
    const { facts, ...meta } = o.judgment;
    it.jMeta = { ...(it.jMeta || {}), ...meta };
    if (facts) it.jFacts = facts;
  }
  it.fromDoc = fromDoc; it.held = held;
  return { ...p, answers, intake: it } as PrepState;
}

export const intakeOf = (p: PrepState): Intake => (p as P).intake || {};
/** 답을 확인했거나 직접 고쳤으면 '서류에서 읽음' 표시를 지운다 */
export function confirmFromDoc(p: PrepState, ids: string[]): PrepState {
  const it = intakeOf(p);
  if (!it.fromDoc || !ids.some((i) => i in it.fromDoc!)) return p;
  const f = { ...it.fromDoc };
  for (const i of ids) delete f[i];
  return { ...p, intake: { ...it, fromDoc: f } } as PrepState;
}
