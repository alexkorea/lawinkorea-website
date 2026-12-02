// LAW-SABEOM-1201 — 반성문·탄원서·서류목록 조립(규칙 + 기본 서식). AI 문장 정리는 없다(ai-hook.ts 자리만).
// 원칙: 입력하지 않은 날짜·가족관계·조치·처분 결과를 만들어 쓰지 않는다. 완료 문장은 조치 상태가 완료일 때만.
import { RULES, PETITION, type PrepState, buildChecklist, selectedCases, TIER_LABEL, optLabel, isSet, eduCards, childList, childName, childOpt, contactRestricted, petitionLinks, hiddenRoles, isPending, noticeButPending, writerFields } from "./rules";
import { officeById } from "./juris";
import { t, withLang, getLang as getLangSafe, type Lang } from "./i18n";
import { type Block, type Doc, BLANK, NEEDS_TRANSLATION, isForeign, todayKo, dateKo } from "./doc-model";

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
  counseling: { done: "상담·교육을 받았습니다.", partial: "상담·교육을 일부 받았습니다.", ongoing: "상담·교육을 받고 있습니다.", planned: "상담·교육을 받을 예정입니다." },
  conflict_env: { done: "갈등이 반복되던 환경을 바꾸었습니다.", partial: "갈등이 반복되던 환경을 일부 바꾸었습니다.", ongoing: "갈등이 반복되던 환경을 바꾸고 있습니다.", planned: "갈등이 반복되던 환경을 바꿀 예정입니다." },
  orders_compliance: { done: "받은 명령을 지키고 있습니다.", partial: "받은 명령의 일부를 이행하였습니다.", ongoing: "받은 명령을 이행하고 있습니다." },
  access_revoked: { done: "업무상 접근 권한이 회수되었습니다.", partial: "업무상 접근 권한이 일부 회수되었습니다.", ongoing: "업무상 접근 권한 회수가 진행 중입니다.", planned: "업무상 접근 권한이 회수될 예정입니다." },
  account_stopped: { done: "문제가 된 계좌·카드·계정 사용을 중단하였습니다.", partial: "문제가 된 계좌·카드·계정 일부의 사용을 중단하였습니다.", ongoing: "문제가 된 계좌·카드·계정 해지를 진행하고 있습니다.", planned: "문제가 된 계좌·카드·계정을 해지할 예정입니다." },
  biz_closed: { done: "영업·알선을 그만두었습니다.", partial: "영업·알선을 일부 정리하였습니다.", ongoing: "영업·알선을 정리하고 있습니다.", planned: "영업·알선을 정리할 예정입니다." },
  treatment: { done: "치료·상담을 받았습니다.", partial: "치료·상담을 일부 받았습니다.", ongoing: "치료·상담을 받고 있습니다.", planned: "치료·상담을 받을 예정입니다." },
  trigger_env: { done: "사건과 관련된 사람·장소·앱과의 연락과 이용을 정리하였습니다.", partial: "사건과 관련된 사람·장소·앱과의 연락과 이용을 일부 정리하였습니다.", ongoing: "사건과 관련된 사람·장소·앱과의 연락과 이용을 정리하고 있습니다.", planned: "사건과 관련된 사람·장소·앱과의 연락과 이용을 정리할 예정입니다." },
  contact_reduced: { done: "근무조·근무지를 바꿔 상대방과의 업무상 접촉을 줄였습니다.", partial: "상대방과의 업무상 접촉을 일부 줄였습니다.", ongoing: "상대방과의 업무상 접촉을 줄이는 조치를 진행하고 있습니다.", planned: "상대방과의 업무상 접촉을 줄이는 조치를 할 예정입니다." },
  route_changed: { done: "접근·연락 제한을 지키기 위해 주소·근무지·동선을 바꾸었습니다.", partial: "주소·근무지·동선을 일부 바꾸었습니다.", ongoing: "주소·근무지·동선을 바꾸고 있습니다.", planned: "주소·근무지·동선을 바꿀 예정입니다." },
  money_mgmt: { done: "도박 계정 이용을 중단하고 금전관리 방식을 바꾸었습니다.", partial: "도박 계정 이용 중단과 금전관리 조치를 일부 하였습니다.", ongoing: "도박 계정 이용 중단과 금전관리 조치를 진행하고 있습니다.", planned: "도박 계정 이용 중단과 금전관리 조치를 할 예정입니다." },
  op_authority_ended: { done: "운영·정산 권한을 모두 정리하였습니다.", partial: "운영·정산 권한을 일부 정리하였습니다.", ongoing: "운영·정산 권한을 정리하고 있습니다.", planned: "운영·정산 권한을 정리할 예정입니다." },
  account_mgmt: { done: "반복 게시를 막도록 계정 관리 방식을 바꾸었습니다.", partial: "계정 관리 방식을 일부 바꾸었습니다.", ongoing: "계정 관리 방식을 바꾸고 있습니다.", planned: "계정 관리 방식을 바꿀 예정입니다." },
  alcohol_care: { done: "음주 문제로 상담·치료를 받았습니다.", partial: "음주 문제 상담·치료를 일부 받았습니다.", ongoing: "음주 문제로 상담·치료를 받고 있습니다.", planned: "음주 문제 상담·치료를 받을 예정입니다." },
  veh_returned: { done: "리스·렌터카 계약을 끝내고 차량을 반납하였습니다.", partial: "리스·렌터카 반납 절차를 일부 마쳤습니다.", ongoing: "리스·렌터카 반납 절차를 진행하고 있습니다.", planned: "리스·렌터카를 반납할 예정입니다." },
  veh_insurance: { done: "그 차량의 보험도 변경·해지하였습니다.", ongoing: "그 차량의 보험 변경·해지를 진행하고 있습니다.", planned: "그 차량의 보험을 변경·해지할 예정입니다." },
  site_closed: { done: "도박장·사이트 운영을 중단하였습니다.", partial: "운영을 일부 중단하였습니다.", ongoing: "운영 중단을 진행하고 있습니다.", planned: "운영을 중단할 예정입니다." },
};
const RECOVERY: Record<string, Ph> = {
  damage_paid: { done: "치료비·수리비를 직접 지급하였습니다.", partial: "치료비·수리비 일부를 직접 지급하였습니다.", ongoing: "치료비·수리비 지급을 진행하고 있습니다.", planned: "치료비·수리비를 지급할 예정입니다." },
  deposit: { done: "법원에 공탁하였습니다.", partial: "법원에 일부 공탁하였습니다.", ongoing: "법원 공탁 절차를 진행하고 있습니다.", planned: "법원에 공탁할 예정입니다." },
  returned: { done: "피해를 입힌 금액·물건을 반환·변제하였습니다.", partial: "피해를 입힌 금액·물건 일부를 반환·변제하였습니다.", ongoing: "반환·변제를 진행하고 있습니다.", planned: "반환·변제할 예정입니다." },
  biz_damage: { done: "업무 피해를 배상하였습니다.", partial: "업무 피해 일부를 배상하였습니다.", ongoing: "업무 피해 배상을 진행하고 있습니다.", planned: "업무 피해를 배상할 예정입니다." },
  post_deleted: { done: "문제가 된 게시물을 비공개·삭제 또는 정정하였습니다.", partial: "문제가 된 게시물 일부를 비공개·삭제 또는 정정하였습니다.", ongoing: "문제가 된 게시물의 비공개·삭제·정정을 진행하고 있습니다.", planned: "문제가 된 게시물을 비공개·삭제 또는 정정할 예정입니다." },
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

const DRUG_IDS = ["drug_use", "drug_trade"];
/** 다투는 사건에서 인정으로 읽힐 수 있는 말 — 자동 문장에서 빼는 기준(보스 8698 3절) */
export const ADMIT_RE = /투약|중독|단약|흡연하였|소지하였|마약을|재범|범행|잘못을\s*인정|인정합니다|반성/;
export const isDisputed = (p: PrepState) => ["partial", "all"].includes(String(p.answers.dispute || ""));
const disputedDrug = (p: PrepState) => isDisputed(p) && selectedCases(p).some((c) => DRUG_IDS.includes(c.id));
// 교육·명령 문장 — 예약과 이수를 나눈다. 다투는 사건은 '참석' 사실만(과정 성격을 붙이지 않음)
function eduSentences(p: PrepState, into: Bucket) {
  const a = p.answers;
  const disp = isDisputed(p);
  for (const kind of RULES.edu.kinds) {
    if (!String(a.edu_basis || "").length || !(Array.isArray(a.edu_basis) ? a.edu_basis : [a.edu_basis]).includes(kind)) continue;
    const st = String(a[`edu_${kind}_status`] || "");
    const nm0 = String(a[`edu_${kind}_name`] || "").trim();
    const org = String(a[`edu_${kind}_org`] || "").trim();
    const d = dateKo(a[`edu_${kind}_date`]);
    const nm = disp ? "교육 과정" : nm0 || (kind === "license" ? "특별교통안전교육" : "교육 과정");
    const at = [org && `${org}의`, disp && nm0 ? `${nm0}` : nm].filter(Boolean).join(" ");
    const obj = `${at}${josaEul(at)}`;
    if (disp) {
      if (st === "done_cert" || st === "done_nocert" || st === "attending") into.done.push(`${d ? d + "에 " : ""}${at}에 참석하였습니다.`);
      else if (st === "reserved") into.planned.push(`${at}에 참석하기로 신청하였습니다${d ? `(${d} 예정)` : ""}.`);
      continue;
    }
    if (st === "done_cert") into.done.push(`${d ? d + "에 " : ""}${obj} 이수하였습니다.`);
    else if (st === "done_nocert") into.done.push(`${d ? d + "에 " : ""}${obj} 이수하였으며, 이수 확인 자료는 받는 대로 내겠습니다.`);
    else if (st === "attending") into.done.push(`${obj} 받고 있습니다.`);
    else if (st === "reserved") into.planned.push(`${obj} 받기로 예약하였습니다${d ? `(${d} 예정, 아직 이수 전)` : "(아직 이수 전)"}.`);
    else if (st === "not_applied") into.planned.push(`${obj} 신청할 예정입니다.`);
  }
}
function josaEul(w: string) {
  const c = w.charCodeAt(w.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return "을(를)";
  return (c - 0xac00) % 28 === 0 ? "를" : "을";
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
    else if (s === "scrapped") prevention.done.push("사건 당시 운전한 제 차량을 폐차하고 말소등록을 마쳤습니다.");
  }
  statusInto(MEASURES, a, asked, prevention);
  eduSentences(p, prevention);
  if (asked.has("commute") && Array.isArray(a.commute) && a.commute.length) {
    const L: Record<string, string> = { shuttle: "통근버스", transit: "대중교통", taxi: "택시", carpool: "동료 차 동승", walk: "걷기·자전거", other: "그 밖의 방법" };
    const list = (a.commute as string[]).map((x) => L[x] || x).join(", ");
    prevention.done.push(`지금은 운전하지 않고 ${list}${josaRo(list)} 출퇴근하고 있습니다.`);
  }
  if (asked.has("license_status")) {
    if (a.license_status === "revoked") prevention.done.push("현재 운전면허는 취소된 상태입니다.");
    if (a.license_status === "suspended") prevention.done.push("현재 운전면허는 정지된 상태입니다.");
  }
  // 합의서 작성과 합의 이행은 따로(보스 8699 6절). 접근·연락 제한 사건은 '협의 중' 문장도 만들지 않는다.
  if (asked.has("settlement")) {
    if (a.settlement === "done") recovery.done.push("피해자와 합의하였습니다.", "합의한 내용은 합의서로 작성하였습니다.");
    if (a.settlement === "done_nodoc") recovery.done.push("피해자와 말로 합의하였습니다(합의서는 없습니다).");
    if (a.settlement === "talking" && !contactRestricted(p)) recovery.done.push("피해자와 합의를 위해 협의하고 있습니다.");
    if (a.settlement === "done" || a.settlement === "done_nodoc") {
      if (a.settlement_paid === "full") recovery.done.push("합의한 내용을 모두 이행하였습니다.");
      if (a.settlement_paid === "partial") recovery.done.push("합의한 내용 중 일부를 이행하였고, 나머지를 이행하고 있습니다.");
      if (a.settlement_paid === "not_yet") recovery.planned.push("합의한 내용은 아직 이행하지 못했으며, 이행하는 대로 자료를 내겠습니다.");
    }
  }
  if (asked.has("insurance_paid")) {
    if (a.insurance_paid === "full") recovery.done.push("보험을 통해 피해 배상금이 지급되었습니다.");
    if (a.insurance_paid === "partial") recovery.done.push("보험금 일부가 지급되었고, 나머지는 아직 지급되지 않았습니다.");
    if (a.insurance_paid === "pending") recovery.done.push("보험 접수를 하였으나 보험금은 아직 지급되지 않았습니다.");
  }
  statusInto(RECOVERY, a, asked, recovery);
  if (asked.has("remaining") && a.remaining === "some") recovery.planned.push(isSet(a.repay_plan) ? "아직 갚지 못한 금액이 남아 있으며, 아래 계획에 따라 갚겠습니다." : "아직 갚지 못한 금액이 남아 있습니다.");
  // 다투는 마약 사건: 치료·유지 문장은 사용을 전제하므로 빼고, 인정으로 읽힐 말이 든 자동 문장도 뺀다
  if (disputedDrug(p)) {
    const T = [MEASURES.treatment.done, MEASURES.treatment.partial, MEASURES.treatment.ongoing, MEASURES.treatment.planned];
    for (const b of [recovery, prevention]) for (const k of ["done", "planned"] as const) b[k] = b[k].filter((t) => !T.includes(t) && !ADMIT_RE.test(t));
  } else if (isDisputed(p)) {
    for (const b of [recovery, prevention]) for (const k of ["done", "planned"] as const) b[k] = b[k].filter((t) => !ADMIT_RE.test(t));
  }
  // 접근·연락 제한 사건: 피해자 연락·탄원·합의 요청 문장은 만들지 않는다(검사기와 같은 규칙)
  if (contactRestricted(p)) for (const b of [recovery, prevention]) for (const k of ["done", "planned"] as const) b[k] = b[k].filter((t) => !solicits(t));
  return { recovery, prevention };
}
function josaRo(w: string) {
  const c = w.charCodeAt(w.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return "(으)로";
  const jong = (c - 0xac00) % 28;
  return jong === 0 || jong === 8 ? "로" : "으로";
}

// ── 피해자 연락 금지(보스 8698 4절) — scripts/review-prep-rules.mjs 의 SOLICIT·NEG 와 같은 규칙 ──
const SOLICIT = /(피해자|상대방|보호\s*대상자|고소인)[^.\n。]{0,25}(탄원|합의|연락|사과)[^.\n。]{0,20}(부탁|요청|받아\s*(오|주|두)|구하|하세요|해\s*주|드리세요|받으세요)|(통해|대신|를\s*시켜)[^.\n。]{0,20}(피해자|상대방)[^.\n。]{0,20}(탄원|합의|연락)/;
const NEG = /(하지\s*마|않|금지|말고|마세요|숨|빼)/;
export const solicits = (t: string) => SOLICIT.test(t) && !NEG.test(t);
/** 사용자가 직접 쓴 문장 중 연락·요청 문구 — 접근·연락 제한 사건이면 '확인 필요'로 표시 */
function flagContact(blocks: Block[], on: boolean): Block[] {
  if (!on) return blocks;
  return blocks.map((b) => (b.t === "p" && solicits(b.text) ? { ...b, check: [...(b.check || []), "접근·연락 제한 — 피해자에게 직접·다른 사람을 통한 탄원·합의 요청 문구는 빼 주세요"] } : b));
}
/** 다투는 사건에서 사용자가 쓴 문장 중 인정으로 읽힐 말 — '확인 필요' 표시(자동 문장에는 처음부터 넣지 않음) */
function flagAdmit(blocks: Block[], on: boolean): Block[] {
  if (!on) return blocks;
  return blocks.map((b) => (b.t === "p" && b.id && !b.id.startsWith("jf") && ADMIT_RE.test(b.text) ? { ...b, check: [...(b.check || []), "혐의를 다투는 중 — 인정으로 읽힐 수 있는 표현"] } : b));
}

// ── LAW-FILL-1201(보스 8829): 빈 서술 절을 채우는 일반 문장 — 구체 사실(날짜·사람·조치·결과) 없이 다짐·인식·요청만.
//   실제 조치를 '했다/하고 있다'고 주장하지 않는다. 다툼·수사/재판 중(neutral)에는 반성·인정 낱말(ADMIT_RE) 없이.
export const FILL = {
  events: "이번 일로 사범심사를 받게 된 데 대하여 제 행동을 깊이 돌아보고 있습니다.",
  eventsNeutral: "사건의 사실관계는 관련 서류를 바탕으로 성실히 확인하겠습니다.",
  reviewLater: "사실관계를 성실히 확인하여 정리한 뒤 다시 말씀드리겠습니다.",
  harm: "제 행동이 다른 사람과 사회에 위험을 줄 수 있었다는 점을 무겁게 받아들이고 있습니다.",
  harmNeutral: "이번 일로 주변 사람들에게 걱정을 끼친 점을 무겁게 생각하고 있습니다.",
  prevention: "앞으로 같은 일이 되풀이되지 않도록 생활 전반을 돌아보고, 대한민국의 법과 질서를 지키며 성실하게 생활하겠습니다.",
  preventionNeutral: "앞으로도 대한민국의 법과 질서를 지키며 성실하게 생활하겠습니다.",
  plan: "맡은 일과 일상생활에 성실하게 임하며, 주변 사람들에게 믿음을 주는 사람이 되도록 노력하겠습니다.",
  stay: "한국에서 이어 온 생활을 계속할 수 있도록 너그러이 살펴 주시기를 부탁드립니다.",
  petFacts: "평소 신청인이 성실하게 생활해 온 모습을 지켜보았습니다.",
  petImpact: "신청인이 한국을 떠나게 되면 신청인을 아끼는 주변 사람들도 어려움을 겪게 될까 걱정됩니다.",
} as const;
export const STAY_CLOSING = "위와 같은 사정을 살펴 주시기를 간곡히 부탁드립니다.";
const filled = (text: string): Block => ({ t: "p", text, filled: true });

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
export const STAGE_LABEL: Record<string, string> = { investigating: "수사", on_trial: "재판" };
/** 수사·재판 중(보스 8764 3): 결과 화면 맨 위 안내 — 화면·목록 문서 공용 */
export const PENDING_NOTE = "사범심사는 수사·재판 등 형사절차가 모두 끝난 뒤 진행됩니다. 지금은 처분이 나온 뒤 낼 자료를 미리 준비하는 단계입니다.";
export const NOTICE_PENDING_NOTE = "출입국에서 출석요구·보완요청·처분을 받았는데 형사절차가 아직 진행 중이라고 답하셨습니다. 통지서 내용을 먼저 확인하세요 — 긴급 상담을 받는 것이 좋습니다.";
export const WM_UNPAID = "초안 — 결제 후 완성본";
export const WM_PENDING = "미리 준비 초안 — 형사절차가 끝난 뒤 완성본";

/** 반성문 작성 방식 선택(확인한 사실만/정리 후 검토)은 수사·재판 중일 때만(보스 8764 3) */
export function needsFactMode(p: PrepState) {
  return isPending(p);
}

/** 필요서류 폼 입력을 반성문 칸으로 옮긴다(다시 묻지 않음 — 확인·수정만) */
export function statementFromPrep(p: PrepState): StatementInput {
  return withLang("ko", () => statementFromPrepKo(p));
}
function statementFromPrepKo(p: PrepState): StatementInput {
  const a = p.answers;
  const stay = p.needs
    .map((n) => {
      const need = RULES.stay_needs.find((x) => x.id === n);
      const v = p.needAnswers[n] || {};
      const parts = [v.who && `${v.who}`, v.what && `${v.what}`, v.freq && `빈도: ${v.freq}`, v.if_leave && `제가 출국하면: ${v.if_leave}`, v.alt_person && `대신할 사람: ${v.alt_person}`].filter(Boolean);
      return parts.length ? `[${need?.label || n}] ${parts.join(" / ")}` : "";
    })
    .filter(Boolean);
  // 자녀별: 국내 재학 → 함께 사는 사람 → 내가 맡는 돌봄 → 출국 시 변화
  childList(p).forEach((k, i) => {
    const parts = [
      k.school && `재학: ${childOpt("school", k.school)}`,
      k.lives_with && `함께 사는 사람: ${childOpt("lives_with", k.lives_with)}`,
      Array.isArray(k.my_care) && k.my_care.length && `제가 맡는 돌봄: ${childOpt("my_care", k.my_care)}`,
      k.special === "yes" && "치료나 특별한 돌봄이 필요함",
      String(k.if_leave || "").trim() && `제가 출국하면: ${String(k.if_leave).trim()}`,
    ].filter(Boolean);
    if (parts.length) stay.push(`[자녀 ${childName(k, i)}] ${parts.join(" / ")}`);
  });
  const stayText = stay.join("\n");
  return {
    office: "", name: "", nationality: "", birth: "", stayStatus: String(a.stay_status || ""), phone: "",
    mode: needsFactMode(p) ? "facts_only" : "normal",
    jFacts: "",
    s1: String(a.facts_admitted || ""),
    s2: "",
    s3: [a.recovery_detail, a.correction_detail].filter(isSet).join("\n"),
    s4: [a.prevention_detail, a.conflict_env_detail, a.trigger_env_detail, a.fam_car_measure, a.repeat_new_measures].filter(isSet).join("\n"),
    s5: [a.plan_detail, a.repay_plan].filter(isSet).join("\n"),
    s6: stayText,
    writtenDate: "", final: false,
  };
}

export function composeStatement(p: PrepState, s: StatementInput, x: IdExtra = {}): Doc {
  return withLang("ko", () => composeStatementKo(p, s, x));
}
function composeStatementKo(p: PrepState, s: StatementInput, x: IdExtra): Doc {
  const a = p.answers;
  const B: Block[] = [];
  const dispute = String(a.dispute || "none");
  const stage = String(a.stage || "");
  // LAW-FILL-1201: 인정·반성 문장을 넣으면 안 되는 경우(수사·재판 중 방식 선택 또는 혐의 다툼)
  const neutral = s.mode !== "normal" || isDisputed(p);
  const draft = !s.final || s.mode === "review_later";
  B.push({ t: "title", text: "반 성 문" });
  B.push({ t: "to", text: `${s.office.trim() || "관할 출입국·외국인관서장"} 귀하` });
  B.push({ t: "h", text: "본인 정보" });
  B.push({ t: "kv", k: "성명", v: s.name || BLANK });
  B.push({ t: "kv", k: "국적", v: s.nationality || BLANK });
  B.push({ t: "kv", k: "생년월일", v: s.birth || BLANK });
  if (x.sex) B.push({ t: "kv", k: "성별", v: x.sex });
  B.push({ t: "kv", k: "체류자격", v: s.stayStatus || BLANK });
  if (x.stayPeriod) B.push({ t: "kv", k: "체류기간", v: x.stayPeriod });
  B.push({ t: "kv", k: "외국인등록번호", v: x.arcNo || BLANK });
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
    B.push(filled(FILL.reviewLater));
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
    B.push(...(f.length ? f : [filled(neutral ? FILL.eventsNeutral : FILL.events)]));
    if (s.mode === "facts_only" && ["partial", "all"].includes(dispute) && isSet(a.facts_disputed))
      B.push({ t: "p", text: `다음 부분은 제 기억과 달라 확인하고 있습니다: ${mark(lines(a.facts_disputed).join(" "))}` });
  }

  // 피해·위험 인식 — 인정 문장은 사실을 인정한(다툼 없음) 경우에만 자동으로 넣는다(완료 기준 4)
  const s2 = paras(s.s2, "s2");
  if (s.mode === "review_later") {
    B.push({ t: "h", text: "피해·위험에 대한 인식" });
    B.push(filled(FILL.harmNeutral));
  } else if (s2.length || (s.mode === "normal" && dispute === "none")) {
    B.push({ t: "h", text: "피해·위험에 대한 인식" });
    B.push(...s2);
    if (s.mode === "normal" && dispute === "none" && !s2.length)
      B.push(filled(FILL.harm));
  }

  const m = autoMeasures(p);
  const rec = [...m.recovery.done.map((t) => ({ t: "p" as const, text: t })), ...paras(s.s3, "s3")];
  if (rec.length) { B.push({ t: "h", text: "피해 회복·시정을 위해 한 일" }); B.push(...rec); }
  const prev = [...m.prevention.done.map((t) => ({ t: "p" as const, text: t })), ...paras(s.s4, "s4"), ...contribution(p)];
  // 실제 조치가 없으면 제목을 '다짐'으로 바꾸고 다짐형 일반 문장만(한 일로 쓰지 않음)
  B.push({ t: "h", text: prev.length ? "실제로 시행한 재발방지 조치" : "재발방지를 위한 다짐" });
  B.push(...(prev.length ? prev : [filled(neutral ? FILL.preventionNeutral : FILL.prevention)]));
  const plan = [...m.prevention.planned, ...m.recovery.planned].map((t) => ({ t: "p" as const, text: t }));
  const plan2 = [...plan, ...paras(s.s5, "s5")];
  B.push({ t: "h", text: "앞으로의 계획" });
  B.push(...(plan2.length ? plan2 : [filled(FILL.plan)]));

  B.push({ t: "h", text: "체류 유지 요청" });
  const sh = stayHistory(p);
  const s6 = paras(s.s6, "s6");
  B.push(...sh, ...s6);
  if (!sh.length && !s6.length) B.push(filled(FILL.stay));
  B.push({ t: "p", text: STAY_CLOSING });
  B.push({ t: "sign", lines: [`작성일: ${s.writtenDate.trim() || todayKo()}`, `작성자: ${s.name || "                "}   (서명)`] });
  return { kind: "statement", title: "반성문", draft, blocks: flagAdmit(flagContact(B, contactRestricted(p)), s.mode !== "normal" || isDisputed(p)), fileBase: "반성문" };
}

// ── 체류 경력·생활 근거지(추가 A, 보스 8756) — 입력이 있을 때만, 입력값 그대로 ──────
const FAM_KO: Record<string, string> = { spouse: "배우자", children: "자녀", parents: "부모", siblings: "형제자매" };
export function stayHistory(p: PrepState): Block[] {
  const a = p.answers;
  const out: string[] = [];
  const y = String(a.first_entry_year || "").trim().replace(/년$/, "");
  const n = String(a.stay_years || "").trim().replace(/년$/, "").replace(/^약\s*/, "");
  if (/^\d{4}$/.test(y) && /^\d{1,2}$/.test(n)) out.push(`저는 ${y}년에 처음 한국에 와서 약 ${n}년 동안 한국에서 생활하였습니다.`);
  else if (/^\d{4}$/.test(y)) out.push(`저는 ${y}년에 처음 한국에 왔습니다.`);
  else if (/^\d{1,2}$/.test(n)) out.push(`저는 약 ${n}년 동안 한국에서 생활하였습니다.`);
  if (a.abroad_history === "none") out.push("그동안 거의 출국하지 않고 한국에서 지냈습니다.");
  if (a.abroad_history === "long" && isSet(a.abroad_detail)) out.push(`해외에 머문 기간은 다음과 같습니다: ${String(a.abroad_detail).trim()}.`);
  const fam = (Array.isArray(a.family_in_korea) ? (a.family_in_korea as string[]) : []).filter((x) => FAM_KO[x]).map((x) => FAM_KO[x]);
  if (fam.length) out.push(a.family_left_home === "none" ? `${fam.join("·")} 등 가족이 모두 한국에 있습니다.` : `한국에는 ${fam.join("·")}${josaGa(fam[fam.length - 1])} 함께 살고 있습니다.`);
  if (a.home_base === "none") {
    const fl = a.family_left_home === "none" && fam.length;
    out.push(fl ? "본국에는 집이나 직장, 재산 같은 생활 근거지가 없어 본국에 돌아가도 생활할 근거지가 없습니다." : "본국에는 집이나 직장, 재산 같은 생활 근거지가 없습니다.");
    if (isSet(a.home_base_detail)) out.push(...lines(a.home_base_detail));
  }
  return out.map((t, i) => ({ t: "p" as const, text: mark(t), id: `sh.${i}` }));
}
function josaGa(w: string) {
  const c = w.charCodeAt(w.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return "이(가)";
  return (c - 0xac00) % 28 === 0 ? "가" : "이";
}
// ── 사회 기여(추가 8, 보스 8775) — 실제 한 활동만, 과장 없이. 금액은 입력값 그대로(있을 때만) ──
export function contribution(p: PrepState): Block[] {
  const a = p.answers;
  const out: string[] = [];
  if (a.volunteer === "yes") {
    const org = String(a.volunteer_org || "").trim();
    const per = String(a.volunteer_period || "").trim();
    const cnt = String(a.volunteer_count || "").trim();
    const where = org ? `${org}에서 ` : "";
    const extra = [per, cnt].filter(Boolean).join(", ");
    const ex = extra ? `(${extra})` : "";
    if (a.volunteer_when === "after_case") out.push(`사건 이후 ${where}자원봉사 활동을 시작하여 이어오고 있습니다${ex}.`);
    else if (a.volunteer_when === "past") out.push(`${where}자원봉사 활동을 한 적이 있습니다${ex}.`);
    else out.push(`${where}자원봉사 활동을 이어오고 있습니다${ex}.`);
  }
  if (a.donation === "yes") {
    const org = String(a.donation_org || "").trim();
    const per = String(a.donation_period || "").trim();
    const amt = String(a.donation_amount || "").trim();
    const ex = [per, amt].filter(Boolean).join(", ");
    out.push(`${org ? `${org}에 ` : ""}기부하였습니다${ex ? `(${ex})` : ""}.`);
  }
  return out.map((t, i) => ({ t: "p" as const, text: mark(t), id: `sc.${i}` }));
}

// ── 탄원서 ───────────────────────────────────────────────────────────────────
export type Fact = { text: string; source: "seen" | "record" | "heard" };
export type PetDraft = { writerName: string; writerPhone: string; office: string; writtenDate: string; answers: Record<string, unknown>; /** 탄원인이 고른 유형(링크 유형과 다르면) */ role?: string;
  /** LAW-I18N-1201: 문단별로 고친 한국어 문장(키 `${i}:${원래 문장}`) */ edits?: Record<string, string> };
const REL_KEYS = ["life_together"];
const FACT_KEYS = ["support", "living_freq", "hospital_freq", "care_freq", "care_support", "childcare_share", "measure_dates", "company_records"];
const IMPACT_KEYS = ["alt_guardian", "daily_change", "living_cost", "alt_family", "work_impact", "ongoing_support"];

/** 유형별 작성자 정보 → 관계 이름(서명란·관계 절) */
export function relationName(role: string, w: Record<string, unknown>): string {
  const pick = (id: string) => { const f = writerFields(role).find((x) => x.id === id); const v = w[id]; return f?.options?.find((o) => o.v === v)?.label || ""; };
  if (role === "parent") return pick("w_parent_kind") || "부모";
  if (role === "spouse") return "배우자";
  if (role === "family") return w.w_rel_exact === "other" ? String(w.w_rel_other || "").trim() || "가족" : pick("w_rel_exact") || "가족";
  if (role === "coworker") return "직장동료";
  if (role === "employer") { const p = pick("w_position"); return p && p !== "그 밖의 직책" ? `고용주 측(${p})` : "고용주 측"; }
  if (role === "friend") return "친구·지인";
  return "";
}
/** 관계 절 문장 — 입력한 것만 */
function relationSentences(role: string, name: string, w: Record<string, unknown>): string[] {
  const v = (id: string) => String(w[id] ?? "").trim();
  const lab = (id: string) => { const f = writerFields(role).find((x) => x.id === id); const x = w[id]; if (Array.isArray(x)) return x.map((y) => f?.options?.find((o) => o.v === y)?.label || "").filter(Boolean); return f?.options?.find((o) => o.v === x)?.label || ""; };
  const rel = relationName(role, w);
  const out: string[] = [];
  if (role === "parent") {
    out.push(`저는 신청인 ${name}의 ${rel}입니다.`);
    if (v("w_cohabit") === "yes") out.push("신청인과 함께 살고 있습니다.");
    if (v("w_cohabit") === "no") out.push(v("w_region") ? `신청인과 따로 살고 있으며, 저는 ${v("w_region")}에 살고 있습니다.` : "신청인과 따로 살고 있습니다.");
    if (v("w_in_korea") === "yes") out.push(v("w_visa") ? `저는 한국에 살고 있습니다(체류자격 ${v("w_visa")}).` : "저는 한국에 살고 있습니다.");
    if (v("w_in_korea") === "no") out.push("저는 한국이 아닌 곳에 살고 있습니다.");
    if (v("w_supported") === "yes") out.push("신청인이 저를 부양하고 있습니다.");
    if (v("w_supported") === "partly") out.push("신청인이 저를 일부 부양하고 있습니다.");
  } else if (role === "spouse") {
    out.push(`저는 신청인 ${name}의 배우자입니다.`);
    if (v("w_married")) out.push(`저희는 ${v("w_married")}에 혼인하였습니다.`);
    if (v("w_cohabit") === "yes") out.push("신청인과 함께 살고 있습니다.");
    if (v("w_cohabit") === "no") out.push("현재 신청인과 따로 살고 있습니다.");
    if (/^\d{1,2}$/.test(v("w_children"))) out.push(v("w_children") === "0" ? "저희 사이에 자녀는 없습니다." : `저희 사이에 자녀가 ${v("w_children")}명 있습니다.`);
    if (v("w_job")) out.push(`저는 ${v("w_job")} 일을 하고 있습니다.`);
  } else if (role === "family") {
    out.push(`저는 신청인 ${name}의 ${rel}입니다.`);
    if (v("w_cohabit") === "yes") out.push("신청인과 함께 살고 있습니다.");
    if (v("w_cohabit") === "no") out.push("신청인과 따로 살고 있습니다.");
  } else if (role === "coworker") {
    const at = [v("w_company"), v("w_dept")].filter(Boolean).join(" ");
    out.push(at ? `저는 ${at}에서 신청인 ${name}과(와) 함께 일하는 동료입니다.` : `저는 신청인 ${name}과(와) 함께 일하는 동료입니다.`);
    if (v("w_since")) out.push(`${v("w_since")}부터 함께 근무하고 있습니다.`);
    const f = lab("w_work_form");
    if (typeof f === "string" && f && v("w_work_form") !== "other") out.push(`신청인과 ${f}에서 일합니다.`);
  } else if (role === "employer") {
    const pos = lab("w_position");
    out.push(v("w_company") ? `저는 신청인 ${name}이(가) 일하는 ${v("w_company")}의 ${typeof pos === "string" && pos && pos !== "그 밖의 직책" ? pos : "관계자"}입니다.` : `저는 신청인 ${name}이(가) 일하는 회사의 ${typeof pos === "string" && pos && pos !== "그 밖의 직책" ? pos : "관계자"}입니다.`);
    const biz = lab("w_is_biz");
    if (v("w_industry")) out.push(`회사의 업종은 ${v("w_industry")}입니다${typeof biz === "string" && biz ? `(${biz})` : ""}.`);
    const hired = dateKo(w.w_hired) || v("w_hired");
    const duty = v("w_duty");
    if (hired && duty) out.push(`신청인은 ${hired}에 채용되어 ${duty} 업무를 맡고 있습니다.`);
    else if (hired) out.push(`신청인은 ${hired}에 채용되었습니다.`);
    else if (duty) out.push(`신청인은 ${duty} 업무를 맡고 있습니다.`);
    const et = lab("w_emp_type");
    if (typeof et === "string" && et) out.push(`고용 형태는 ${et}입니다.`);
    if (v("w_records") === "yes") out.push("회사에는 이 내용을 확인할 수 있는 기록이 있습니다.");
  } else if (role === "friend") {
    const kinds = lab("w_friend_kind");
    const list = [...(Array.isArray(kinds) ? kinds.filter((k) => k !== "직접 입력") : []), v("w_friend_other")].filter(Boolean);
    out.push(list.length ? `저는 신청인 ${name}과(와) ${list.join("·")}(으)로 알게 된 사이입니다.` : `저는 신청인 ${name}의 친구(지인)입니다.`);
  }
  return out.map((t) => t.replace("이(가) 일하는", josaOf(name, "이", "가") + " 일하는").replace(`${name}과(와)`, `${name}${josaOf(name, "과", "와")}`));
}
function josaOf(w: string, a: string, b: string) {
  const c = w.charCodeAt(w.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return `${a}(${b})`;
  return (c - 0xac00) % 28 === 0 ? b : a;
}

export function composePetition(role0: string, sharedName: string, d: PetDraft, final: boolean): Doc {
  return withLang("ko", () => composePetitionKo(role0, sharedName, d, final));
}
function composePetitionKo(role0: string, sharedName: string, d: PetDraft, final: boolean): Doc {
  const role = d.role || role0;
  const R = PETITION.roles.find((r) => r.id === role);
  const qs = [...PETITION.common, ...(R?.questions || [])];
  const label = (id: string) => { const q = qs.find((x) => x.id === id); return q?.doc || q?.label || id; };
  const val = (id: string) => {
    const q = qs.find((x) => x.id === id);
    const v = d.answers[id];
    if (q?.options) return q.options.find((o) => o.v === v)?.label || "";
    return String(v ?? "").trim();
  };
  const w = d.answers;
  const facts: Fact[] = ["changes", "seen_measures", "accompanied"].flatMap((k) => (Array.isArray(d.answers[k]) ? (d.answers[k] as Fact[]) : [])).filter((f) => f && f.text && f.text.trim());
  const rel = relationName(role, w);
  const birth = dateKo(w.w_birth) || String(w.w_birth || "").trim();
  const nat = String(w.w_nationality || "").trim();
  const B: Block[] = [];
  B.push({ t: "title", text: "탄 원 서" });
  B.push({ t: "to", text: `${d.office.trim() || "관할 출입국·외국인관서장"} 귀하` });
  B.push({ t: "h", text: "탄원인 정보" });
  B.push({ t: "kv", k: "탄원인", v: d.writerName || BLANK });
  B.push({ t: "kv", k: "생년월일", v: birth || BLANK });
  if (nat) B.push({ t: "kv", k: "국적", v: nat });
  if (d.writerPhone) B.push({ t: "kv", k: "연락처", v: d.writerPhone });
  B.push({ t: "kv", k: "신청인과의 관계", v: rel || BLANK });
  B.push({ t: "kv", k: "신청인", v: sharedName });

  B.push({ t: "h", text: "1. 신청인과의 관계" });
  const relS = relationSentences(role, sharedName, w);
  B.push(...relS.map((t) => ({ t: "p" as const, text: mark(t) })));
  const relKv = ["known_period", "meet_freq", ...REL_KEYS].map((k) => [k, val(k)] as const).filter(([, v]) => v);
  for (const [k, v] of relKv) B.push({ t: "p", text: mark(`${label(k)}: ${v}`) });
  if (!relS.length && !relKv.length) B.push(filled(`저는 신청인 ${sharedName}${josaOf(sharedName, "을", "를")} 가까이에서 지켜보아 온 사람입니다.`));

  B.push({ t: "h", text: "2. 제가 직접 확인한 사실" });
  const direct = facts.filter((f) => f.source !== "heard");
  for (const f of direct) B.push({ t: "p", text: mark(`· ${f.text.trim()} (${f.source === "seen" ? "직접 봄" : "기록으로 확인"})`) });
  for (const k of FACT_KEYS) { const v = val(k); if (v) B.push({ t: "p", text: mark(`${label(k)}: ${v}`) }); }
  if (!direct.length && !FACT_KEYS.some((k) => val(k))) B.push(filled(FILL.petFacts));
  const heard = facts.filter((f) => f.source === "heard");
  if (heard.length) {
    B.push({ t: "p", text: "아래는 제가 직접 보지 못하고 전해 들은 내용입니다." });
    for (const f of heard) B.push({ t: "p", text: mark(`· ${f.text.trim()} (전해 들음)`) });
  }

  B.push({ t: "h", text: "3. 신청인이 출국하면 생기는 영향" });
  const imp = [val("leave_impact"), ...IMPACT_KEYS.map((k) => (val(k) ? `${label(k)}: ${val(k)}` : ""))].filter(Boolean);
  B.push(...(imp.length ? imp.map((t) => ({ t: "p" as const, text: mark(t) })) : [filled(FILL.petImpact)]));

  B.push({ t: "h", text: "4. 출입국에 드리는 부탁" });
  B.push(...(val("request") ? paras(val("request")) : [filled("위 사정을 살펴 신청인에 대한 결정을 하실 때 참고해 주시기를 부탁드립니다.")]));
  B.push({ t: "sign", lines: [`작성일: ${d.writtenDate.trim() || todayKo()}`, `탄원인: ${d.writerName || "                "}   (서명)`, `생년월일: ${birth || "                "}`, rel ? `신청인과의 관계: ${rel}` : "신청인과의 관계:"] });
  return { kind: "petition", title: "탄원서", draft: !final, blocks: B, fileBase: "탄원서" };
}

// ── 필요서류 결과 ────────────────────────────────────────────────────────────
// LAW-I18N-1201: 필요서류 목록은 한국어(제출·상담용)와 화면 언어(확인용) 두 가지 — lang 으로 고른다(문구는 t, 규칙은 언어별 RULES)
export function composeChecklist(p: PrepState, lang: Lang = "ko"): Doc {
  return withLang(lang, () => composeChecklistIn(p));
}
const dateL = (iso?: unknown) => (getLangSafe() === "ko" ? dateKo(iso) : String(iso || ""));
function composeChecklistIn(p: PrepState): Doc {
  const B: Block[] = [{ t: "title", text: t("사범심사 준비 서류 목록") }];
  B.push({ t: "note", text: t("관할 출입국이 요청한 서류를 우선 확인하세요. 이 목록은 입력한 내용으로 만든 준비 안내이며 결과를 약속하지 않습니다.") });
  const cases = selectedCases(p).map((c) => c.label);
  if (cases.length) B.push({ t: "kv", k: t("선택한 사건 유형"), v: cases.join(", ") + " " + t("(공식 죄명이 아닐 수 있음)") });
  // LAW-JURIS-1201: 관할 출입국(1단계 서류·주소에서 고른 관서)
  const off = officeById((p as PrepState & { intake?: { officeId?: string } }).intake?.officeId);
  if (off) B.push({ t: "kv", k: t("관할 출입국·외국인관서"), v: `${off.name} (${off.addr} · ${off.tel})` });
  if (isPending(p)) B.push({ t: "note", text: t(PENDING_NOTE) });
  if (noticeButPending(p)) B.push({ t: "note", text: t(NOTICE_PENDING_NOTE) });
  if (isDisputed(p)) B.push({ t: "note", text: t("혐의(사실관계)를 다투는 중 — 서류와 문서에는 확인된 사실만 적고, 인정하는 표현은 넣지 않습니다.") });
  const secs = buildChecklist(p);
  const cards = eduCards(p);
  const put = (sec: (typeof secs)[number]) => {
    if (!sec.rows.length) return;
    B.push({ t: "h", text: sec.title });
    for (const r of sec.rows) {
      const parts = [`${r.held ? "■" : "□"} ${r.name}  [${TIER_LABEL[r.tier]} · ${r.status}${r.tier !== "notice" && r.missing ? " · " + t("증빙 미확보") : ""}]`, t("입증할 사실: {x}", { x: r.proves }), t("발급·확보 방법: {x}", { x: r.how })];
      if (r.alt) parts.push(t("대체자료: {x}", { x: r.alt }));
      if (r.use) parts.push(t("활용: {x}", { x: r.use }));
      B.push({ t: "p", text: parts.join("\n") });
    }
  };
  // 통지서에서 요구한 자료가 맨 위 → 교육·명령 카드 → 나머지
  secs.filter((x) => x.id === "notice").forEach(put);
  if (cards.length) {
    B.push({ t: "h", text: t("교육·명령 카드") });
    for (const c of cards) {
      const parts = [`■ ${c.userName || c.program} [${c.kindLabel}]`, t("프로그램: {x}", { x: c.program }), t("대상: {x}", { x: c.target }), t("신청·확인처: {x}", { x: c.userOrg ? `${c.userOrg} (${t("안내: {x}", { x: c.where })})` : c.where }), t("확보할 증빙: {x}", { x: c.evidence }), t("이행 상태: {x}", { x: `${c.status}${c.date ? ` · ${dateL(c.date)}` : ""}` })];
      if (c.certNote) parts.push(t(c.certNote));
      if (c.disputed) parts.push(t("혐의를 다투는 중 — 참석 사실만 표시"));
      B.push({ t: "p", text: parts.join("\n") });
    }
  }
  secs.filter((x) => x.id !== "notice" && x.id !== "criminal_ref").forEach(put);
  secs.filter((x) => x.id === "criminal_ref").forEach(put);
  const links = petitionLinks(p);
  if (links.length) {
    B.push({ t: "h", text: t("같은 답을 문서에 연결") });
    for (const l of links) B.push({ t: "p", text: t("{role} 탄원서 — {ask}", { role: PETITION.roles.find((r) => r.id === l.role)?.label || l.role, ask: l.ask }) });
  }
  if (hiddenRoles(p).length) B.push({ t: "note", text: PETITION.victim_hidden_note });
  if (p.situation === "disposition") {
    B.splice(2, 0, { t: "note", text: t("처분서: {name} · 받은 날 {recv} · 적힌 기한 {due} — 입력한 값이므로 처분서 원본과 꼭 대조하세요.", { name: optLabel("disp_name", p.answers.disp_name) || t("(이름 미입력)"), recv: dateL(p.answers.disp_received) || t("(미입력)"), due: dateL(p.answers.disp_deadline) || t("(미입력)") }) });
  }
  return { kind: "checklist", title: t("사범심사 준비 서류 목록"), draft: false, blocks: B, fileBase: getLangSafe() === "ko" ? "사범심사_준비서류" : "review-prep-checklist_" + getLangSafe() };
}
