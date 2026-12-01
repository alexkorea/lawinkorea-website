// LAW-JURIS-1201 (보스 msg 8799) — 주소(외국인등록증 뒷면 체류지 또는 직접 입력) → 관할 출입국·외국인관서.
//  계산은 이 브라우저 안에서 설정 JSON(content/review-prep/jurisdiction.yaml 생성물)으로만 한다 — 주소는 서버로 보내지 않는다.
//  표에 없거나 시·도가 겹쳐 하나로 못 정하면 추측하지 않고 '관할 확인 필요' 또는 후보 고르기로 돌려준다.
import DATA from "../../data/review-prep-rules.generated.json";

export type Office = { id: string; name: string; kind: "청" | "사무소" | "출장소"; addr: string; tel: string; areas: Record<string, string[]> };
type Jur = { unknown_note: string; sido_alias: Record<string, string[]>; offices: Office[] };
export const JUR = (DATA as unknown as { jurisdiction: Jur }).jurisdiction;
export const OFFICES = JUR.offices;
export const UNKNOWN_NOTE = JUR.unknown_note;
export const officeById = (id?: string) => OFFICES.find((o) => o.id === id);

/** 반성문·탄원서 제출처 문구: "○○출입국·외국인청장" (문서에서 뒤에 ' 귀하'가 붙는다) */
export const officeTo = (o: Office) => `${o.name}장`;

// 시·도 별칭 — 긴 이름부터 맞춘다
const ALIAS: [string, string][] = Object.entries(JUR.sido_alias).flatMap(([sido, al]) => al.map((a) => [a, sido] as [string, string])).sort((a, b) => b[0].length - a[0].length);

export type Area = { sido?: string; sigungu?: string; gu?: string };
export type JurResult =
  | { status: "ok"; office: Office; area: Required<Pick<Area, "sido">> & Area }
  | { status: "choose"; options: { office: Office; area: Area }[]; area: Area }
  | { status: "unknown"; area: Area; reason: "no_sido" | "not_in_table" | "empty" };

const clean = (s: string) => s.replace(/\([^)]*\)/g, " ").replace(/[,，]/g, " ").replace(/\s+/g, " ").trim();

/** 주소에서 시·도 / 시·군·구(+일반구) 를 뽑는다. 번지·도로명 이하는 버린다. */
export function parseArea(addr: string): Area {
  const t = clean(addr);
  if (!t) return {};
  let sido: string | undefined;
  let rest = t;
  for (const [a, s] of ALIAS) {
    const m = new RegExp(`(?:^|\\s)${a}(?=\\s|$)`).exec(t);
    if (m) { sido = s; rest = t.slice(m.index + m[0].length); break; }
  }
  const toks = rest.split(" ").filter(Boolean);
  let sigungu: string | undefined, gu: string | undefined;
  for (let i = 0; i < Math.min(toks.length, 4); i++) {
    const w = toks[i];
    if (/^[가-힣]{1,6}(시|군|구)$/.test(w)) {
      if (!sigungu) { sigungu = w; if (/시$/.test(w) && toks[i + 1] && /^[가-힣]{1,4}구$/.test(toks[i + 1])) gu = toks[i + 1]; break; }
    }
  }
  if (!sido && sigungu && /^(제주시|서귀포시)$/.test(sigungu)) sido = "제주특별자치도";
  // 세종특별자치시는 시·군·구가 없다
  if (sido === "세종특별자치시" && !sigungu) sigungu = "*";
  return { sido, sigungu, gu };
}

function lookup(sido: string, sigungu?: string): Office | undefined {
  for (const o of OFFICES) {
    const list = o.areas[sido];
    if (!list) continue;
    if (list.includes("*")) return o;
    if (sigungu && list.includes(sigungu)) return o;
  }
  return undefined;
}

/** 주소 → 관할 관서. 시·도가 없으면 시·군·구 이름이 한 곳에만 있을 때만 정한다(동구·고성군·광주시 등은 고르기). */
export function findJurisdiction(addr: string): JurResult {
  const area = parseArea(addr);
  if (!area.sido && !area.sigungu) return { status: "unknown", area, reason: "empty" };
  if (area.sido) {
    const o = lookup(area.sido, area.sigungu);
    if (o) return { status: "ok", office: o, area: { ...area, sido: area.sido } };
    return { status: "unknown", area, reason: "not_in_table" };
  }
  const hits: { office: Office; area: Area }[] = [];
  for (const o of OFFICES) for (const [sido, list] of Object.entries(o.areas)) if (list.includes(area.sigungu!)) hits.push({ office: o, area: { sido, sigungu: area.sigungu } });
  // '광주시'만 적은 경우: 경기도 광주시 vs 전남광주통합특별시(옛 광주광역시)
  if (area.sigungu === "광주시") { const g = officeById("gwangju"); if (g) hits.push({ office: g, area: { sido: "전남광주통합특별시" } }); }
  if (hits.length === 1) return { status: "ok", office: hits[0].office, area: { ...hits[0].area, sido: hits[0].area.sido! } };
  if (hits.length > 1) return { status: "choose", options: hits, area };
  return { status: "unknown", area, reason: "no_sido" };
}

/** 화면에 보여 줄 지역(번지 없이) */
export const areaLabel = (a: Area) => [a.sido, a.sigungu !== "*" ? a.sigungu : "", a.gu].filter(Boolean).join(" ");
