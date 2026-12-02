// LAW-AI-1201 — 반성문·탄원서 AI 문장 작성의 공용 부분(서버·브라우저 공용, 외부 호출 없음).
//  · 요청 형식(PolishRequest): 절마다 '입력 사실'(기본 서식이 만든 문장 + 고객이 적은 짧은 답)만 보낸다.
//    이름·연락처·외국인등록번호는 브라우저에서 자리표시자로 바꾼 뒤 보낸다(maskPII).
//  · 프롬프트(buildPrompt): 정해진 절 순서·공문체·입력에 없는 사실 금지.
//  · 가드(guardOutput): 생성 문장의 숫자·날짜·금액·고유명사·완료/합의/전액 표현·인정 문장·확률/보장·피해자 연락·감정 호소를
//    입력과 대조 → 어긋난 문장은 빼고 기본 서식 문장으로 바꾼 뒤 '확인 필요' 표시.

export type PolishKind = "statement" | "petition";
export type PolishSection = { id: string; title: string; facts: string[] };
export type PolishRequest = {
  kind: PolishKind;
  /** statement: normal | facts_only | review_later — 다툼·수사 중이면 facts_only */
  mode: "normal" | "facts_only" | "review_later";
  role?: string; // 탄원인 유형 라벨(부모·직장동료 …)
  context: string[]; // 사건 유형·형사절차 단계 등(문장에 그대로 쓰지 않는 배경)
  sections: PolishSection[];
  srcLang?: string; // 입력에 한국어 아닌 문장이 있으면 'other'
  only?: string; // 이 절만 다시 쓰기
  variant?: number; // 다시 쓰기 횟수(문장 표현만 바꾸도록)
  model?: string; // QA 비교용(허용 목록 안에서만)
  lang?: string; // LAW-I18N-1201: 화면(입력) 언어 — 외국어 입력이면 [src_ko] 대조
};
export type OutPara = { text: string; check?: string[]; base?: boolean };
export type PolishResult = {
  sections: Record<string, OutPara[]>;
  flagged: number;
  provider: string;
  model: string;
  crossCheck?: string; // 원문 언어 대조 요약(2차 — 지금은 구조만)
  usage?: { input: number; output: number; neurons?: number; usd?: number; calls?: number };
  /** limit = Claude 사용 한도 초과로 무료 AI 로 씀, error = Claude 오류로 무료 AI 로 씀 */
  fallback?: "limit" | "error";
  repeats?: { first: number; after: number; dropped: number; copiedFirst?: number; copiedAfter?: number };
};

export const PH_APPLICANT = "{신청인}";
export const PH_WRITER = "{탄원인}";

// ── 개인정보 가리기(브라우저에서 보내기 전) ──────────────────────────────
const RE_ARC = /\b\d{6}\s*-\s*[1-8]\d{6}\b/g;
const RE_PHONE = /(?:\+?82[-\s]?)?0?1[016789][-\s.]?\d{3,4}[-\s.]?\d{4}|0\d{1,2}[-\s.]\d{3,4}[-\s.]\d{4}/g;
const RE_MAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const RE_PASSPORT = /\b[A-Z]{1,2}\d{7,8}\b/g;
export function maskPII(text: string, names: { applicant?: string; writer?: string; aliases?: string[]; secrets?: string[] }): string {
  let t = text.replace(RE_ARC, "[등록번호]").replace(RE_MAIL, "[메일]").replace(RE_PHONE, "[연락처]").replace(RE_PASSPORT, "[여권번호]");
  // LAW-UPLOAD-1201: 신분증에서 불러온 번호(등록번호·여권번호)는 형식과 상관없이 글자 그대로 가린다. 영문 이름 등 별칭은 신청인 자리표시자로.
  for (const s of names.secrets || []) { const v = (s || "").trim(); if (v.length >= 4) t = t.split(v).join("[가림]"); }
  for (const a of names.aliases || []) { const v = (a || "").trim(); if (v.length >= 2) t = t.split(v).join(PH_APPLICANT); }
  for (const [n, ph] of [[names.applicant, PH_APPLICANT], [names.writer, PH_WRITER]] as const) {
    const s = (n || "").trim();
    if (s.length >= 2) t = t.split(s).join(ph);
  }
  return t;
}
export function fillPII(text: string, names: { applicant?: string; writer?: string }): string {
  return text
    .split(PH_APPLICANT).join((names.applicant || "").trim() || "신청인")
    .split(PH_WRITER).join((names.writer || "").trim() || "탄원인");
}

// ── 프롬프트 ──────────────────────────────────────────────────────────────
const SEC_GUIDE: Record<string, string> = {
  // 반성문
  events: "사건 경과. 입력된 사실을 시간 순서로 간결하고 분명하게 쓴다. 변명·책임 전가 표현 없이.",
  harm: "피해·위험에 대한 인식. 그 행동이 다른 사람과 사회에 어떤 위험·피해를 줄 수 있었는지 본인이 구체적으로 이해하고 있음을 보여 준다(입력에 없는 피해 사실은 만들지 말 것).",
  recovery: "피해 회복·시정을 위해 한 일. 한 일을 입력된 상태 그대로 쓰고, 그것이 피해 회복에 어떤 의미인지 한 문장으로 잇는다.",
  prevention: "실제로 시행한 재발방지 조치. 각 조치가 같은 일이 다시 일어날 위험을 어떻게 줄이는지 구체적으로 연결한다. 진행 중·예정인 것은 완료처럼 쓰지 않는다.",
  plan: "앞으로의 계획. 예정·진행 중인 조치를 예정으로 쓰고, 기한은 입력에 있을 때만 쓴다.",
  stay: "체류 유지 요청. 한국에서의 생활 사정(가족 돌봄·치료·직장·학업)이 왜 중요한지, 출국하면 누구에게 어떤 어려움이 생기는지 입력된 범위에서 구체적으로 쓴다. 마지막에 사정을 살펴 달라는 정중한 부탁 한 문장.",
  // 탄원서(탄원인 1인칭)
  rel: "탄원인과 신청인의 관계. 관계·알고 지낸 기간·만나는 빈도를 자연스러운 문장으로(탄원인 1인칭 '저는').",
  facts: "탄원인이 직접 보거나 기록으로 확인한 사실. 사실마다 '직접 보았습니다' 또는 '기록으로 확인하였습니다'처럼 어떻게 알았는지를 그대로 남긴다. 전해 들은 내용은 이 절에 없다.",
  impact: "신청인이 출국하면 생기는 영향. 누구에게 어떤 어려움이 생기는지 입력된 범위에서 구체적으로.",
  request: "출입국에 드리는 부탁. 결과를 단정하거나 요구하지 않고 사정을 살펴 달라는 정중한 부탁 1~2문장.",
};

/** LAW-STORE-1201(보스 8709): 짧은 입력 → 좋은 문단 예시 3쌍. 사실은 입력 그대로, '왜 의미 있는지·누가 어떤 어려움'만 덧붙인다. */
export const FEWSHOT = [
  "〈예시 1 — 재발방지 조치〉\n입력: 차 열쇠는 아내가 보관 / 통근버스로 출퇴근\n좋은 문단: 저는 차 열쇠를 아내에게 맡겨 두어, 제 판단만으로는 운전대를 잡을 수 없도록 하였습니다. 출퇴근도 통근버스로 하고 있어 평소 생활에서 제가 차를 몰아야 할 일이 생기지 않습니다. 운전을 결심하는 순간에 다른 사람의 손을 거치도록 바꾸어 둔 것이어서, 같은 일이 다시 일어날 수 있는 상황 자체를 줄이고 있습니다.",
  "〈예시 2 — 체류 사정(반성문)〉\n입력: 한국에 같이 사는 어머니 신장 투석, 병원 동행은 저만 가능\n좋은 문단: 저는 한국에서 어머니와 함께 살며 어머니를 돌보고 있습니다. 어머니는 신장 투석 치료를 받고 계신데, 병원에 모시고 갈 수 있는 가족은 저 한 사람뿐입니다. 제가 출국하게 되면 어머니는 정해진 치료를 받으러 다니는 일부터 어려워지고, 곁에서 돌볼 사람도 없게 됩니다.",
  "〈예시 3 — 출국 시 영향(직장 동료 탄원서)〉\n입력: 같은 라인에서 함께 일함, 빠지면 야간조 인원 부족\n좋은 문단: 저는 신청인과 같은 라인에서 함께 일하고 있습니다. 신청인이 출국하게 되면 야간조 인원이 모자라 남은 동료들이 그 자리를 나누어 맡아야 합니다. 함께 일하는 사람으로서, 신청인이 빠진 자리가 곧바로 동료들의 부담으로 이어진다는 점을 말씀드립니다.",
].join("\n\n");

// ── 반복 표현 검사(LAW-STORE-1201) ─────────────────────────────────────────
const eoj = (s: string) => s.replace(/[^\p{L}\p{N}\s{}]/gu, " ").split(/\s+/).filter(Boolean);
const nz = (s: string) => s.replace(/[^\p{L}\p{N}]/gu, "");
/** 출력 문장들 사이에서 되풀이된 표현(3어절 이상 같은 연쇄, 또는 띄어쓰기 빼고 14자 이상 같은 부분)을 찾는다. 입력 사실에 있는 표현은 제외. */
export function findRepeats(paras: string[], corpus: string): string[] {
  const sents = paras.flatMap(splitSentences);
  const C = nz(corpus);
  const seen = new Map<string, number>();
  const out = new Set<string>();
  sents.forEach((s, si) => {
    const w = eoj(s);
    const mine = new Set<string>();
    for (let i = 0; i + 3 <= w.length; i++) {
      const seq = w.slice(i, i + 3);
      const key = seq.join(" ");
      if (nz(key).length < 9 || !seq.some((x) => x.length >= 3) || C.includes(nz(key)) || /\{/.test(key)) continue;
      if (mine.has(key)) continue;
      mine.add(key);
      const prev = seen.get(key);
      if (prev !== undefined && prev !== si) out.add(key); else seen.set(key, si);
    }
  });
  // 띄어쓰기만 다른 긴 공통 부분(14자 이상)
  const N = sents.map(nz);
  for (let a = 0; a < N.length; a++) for (let b = a + 1; b < N.length; b++) {
    const x = N[a], y = N[b];
    for (let i = 0; i + 14 <= x.length; i++) {
      const sub = x.slice(i, i + 14);
      if (y.includes(sub) && !C.includes(sub)) { out.add(sub); break; }
    }
  }
  // 겹치는 조각은 긴 것 하나만
  const arr = Array.from(out);
  return arr.filter((k) => !arr.some((o) => o !== k && nz(o).includes(nz(k)) && nz(o).length > nz(k).length)).slice(0, 8);
}
/** 예시(FEWSHOT) 문장을 그대로 베낀 부분(띄어쓰기 빼고 16자 이상, 입력에 없는 것) */
export function copiedFromExamples(paras: string[], corpus: string): string[] {
  const ex = nz(FEWSHOT.split("\n").filter((l) => l.startsWith("좋은 문단:")).join(""));
  const C = nz(corpus);
  const out = new Set<string>();
  for (const s of paras.flatMap(splitSentences)) {
    const x = nz(s);
    for (let i = 0; i + 16 <= x.length; i++) { const sub = x.slice(i, i + 16); if (ex.includes(sub) && !C.includes(sub)) { out.add(s.slice(0, 40)); break; } }
  }
  return Array.from(out).slice(0, 5);
}
/** 다시 쓰기 뒤에도 남은 반복: 뒤에 나온 문장 중 반복 표현을 담고 숫자가 없는 문장을 뺀다(절에 문장이 하나뿐이면 둔다). */
export function dropRepeats(sections: Record<string, string[]>, reps: string[]): { sections: Record<string, string[]>; dropped: number } {
  if (!reps.length) return { sections, dropped: 0 };
  const firstSeen = new Set<string>();
  let dropped = 0;
  const res: Record<string, string[]> = {};
  for (const [id, paras] of Object.entries(sections)) {
    const total = paras.flatMap(splitSentences).length;
    let kept = 0;
    res[id] = paras.map((p) => splitSentences(p).filter((s) => {
      const n = nz(s);
      const hit = reps.filter((r) => n.includes(nz(r)));
      if (!hit.length) { kept++; return true; }
      const fresh = hit.some((r) => !firstSeen.has(r));
      hit.forEach((r) => firstSeen.add(r));
      if (fresh || /\d/.test(s) || (kept === 0 && total <= 1)) { kept++; return true; }
      dropped++;
      return false;
    }).join(" ")).filter(Boolean);
    if (!res[id].length) res[id] = paras;
  }
  return { sections: res, dropped };
}

export function buildPrompt(req: PolishRequest): { system: string; user: string } {
  const who = req.kind === "statement"
    ? "신청인 본인이 관할 출입국·외국인관서장에게 내는 반성문"
    : `탄원인(${req.role || "지인"})이 신청인을 위해 관할 출입국·외국인관서장에게 내는 탄원서`;
  const rules = [
    "당신은 한국 출입국 사범심사에 제출할 문서의 문장을 다듬는 작성 보조자입니다.",
    `문서: ${who}. 읽는 사람은 출입국 심사 담당 공무원입니다.`,
    "목표: 고객이 짧게 적은 사실을, 심사 담당자가 사정과 조치의 의미를 분명히 이해할 수 있도록 공손한 한국어 공문체(~습니다/~하였습니다)의 완성된 문단으로 씁니다.",
    "반드시 지킬 규칙:",
    "1. [입력 사실]에 없는 사실을 절대 만들지 마세요. 특히 날짜·기간·금액·횟수·사람 이름·회사·병원·기관 이름·가족관계·합의·변제·공탁·치료/교육 완료·차량 매각/이전 완료·직장 조치·형사처분/판결 결과를 새로 쓰지 마세요. 입력에 있는 숫자와 날짜는 그대로 옮기세요.",
    "2. 입력에 '예정', '진행 중', '일부', '아직'으로 적힌 일은 그대로 예정·진행 중·일부로 쓰세요. 완료처럼 쓰지 마세요.",
    "3. '완료', '전액', '모두 갚았다', '합의하였다' 같은 표현은 입력에 같은 내용이 있을 때만 쓰세요.",
    "4. 결과를 보장하거나 가능성·확률을 말하지 마세요(예: '반드시 허가', '가능성이 높다', '보장').",
    "5. 피해자에게 연락하거나 찾아가겠다는 내용을 쓰지 마세요. 피해자 언급은 사과와 이미 한 회복 노력 범위에서만.",
    "6. 과장된 감정 호소(눈물, 목숨, 제발, 무릎 꿇고 등)와 과장된 단정('완전히 차단', '원천 차단', '전혀 없다')을 쓰지 마세요. 진정성은 구체적 사실과 조치로 보여 주세요.",
    "6-1. 입력에 없는 상태나 결과를 추측해 단정하지 마세요(예: 매매계약만 했는데 '차량은 이제 제 소유가 아니다', '매각하여 차단했다').",
    "6-2. 각 사실 뒤에, 그 사실이 심사에서 왜 의미가 있는지(재발 위험을 줄이는 이유, 피해 회복의 의미, 한국 생활이 필요한 이유)를 설명하는 문장을 덧붙여 읽는 사람이 필요성을 느끼게 하세요. 설명 문장에도 새로운 사실은 넣지 않습니다.",
    "7. 이름 자리에는 {신청인}, {탄원인} 자리표시자를 그대로 쓰세요. 다른 이름을 만들지 마세요. [연락처] 같은 대괄호 표시는 문장에 넣지 마세요.",
    "8. 한국어가 아닌 입력은 뜻을 바꾸지 말고 한국어로 옮겨 쓰세요. 출력은 모두 한국어입니다.",
    "9. 절 제목, 머리말, 맺음말, 설명, 마크다운(#, *, -)을 쓰지 말고, 아래 형식만 출력하세요. 문단 안에서 절 제목을 되풀이하지 마세요(예: '확인한 사건 경과를 살펴보면').",
  ];
  if (req.kind === "statement")
    rules.push("10. 반성문은 신청인 본인이 쓰는 글입니다. 처음부터 끝까지 1인칭('저는', '제가', '저의')으로 쓰고 {신청인}이라고 쓰지 마세요.");
  if (req.kind === "statement" && req.mode !== "normal")
    rules.push("11. 이 사건은 수사·재판 중이거나 본인이 사실을 다투고 있습니다. 혐의를 인정하거나 반성·사죄·범행·잘못을 인정하는 표현을 쓰지 말고, 입력에 적힌 '직접 확인한 사실'만 중립적으로 쓰세요.");
  if (req.kind === "petition")
    rules.push("10. 탄원인 1인칭('저는')으로 쓰고, 탄원인이 직접 보지 않은 일을 본 것처럼 쓰지 마세요.");
  rules.push("12. 같은 표현·같은 문장 틀을 문서 안에서 두 번 이상 쓰지 마세요(예: '…의 중요성을 다시 한번 깨닫게 해주었습니다', '이러한 조치들은 저에게 …'를 여러 절에서 되풀이). 같은 사실을 여러 절에 되풀이하지 말고, 절마다 그 절에서만 할 수 있는 말을 쓰세요. 막연한 다짐('더욱 책임감 있게 행동하겠습니다')보다 입력된 구체적 사실을 쓰세요.");
  rules.push("13. 짧은 입력을 풀어 쓰는 방법: ① 입력된 사실을 그대로 분명하게 쓰고 ② 그 사실이 왜 의미 있는지 — 재발방지 조치는 '어떤 위험 상황을 어떻게 막는지', 체류 사정은 '출국하면 누가 어떤 구체적 어려움을 겪는지' — 를 입력된 사실에서 바로 따라 나오는 범위에서 설명합니다. 이 설명에도 새 사실(새 사람, 새 장소, 새 날짜·기간, 새 행동, 새 진단·병명)은 넣지 않습니다.");
  rules.push("14. 이 규칙들을 문서에 드러내지 마세요. 예정인 일은 그냥 예정으로 쓰면 되고, '완료되었다고 말씀드리지 않겠습니다', '예정된 일로 구분하여 두겠습니다', '확인한 범위를 넘어 단정하여 적지 않았습니다', '입력하신 대로' 같은, 글을 어떻게 썼는지 설명하는 문장은 쓰지 마세요.");
  rules.push("15. 입력 사실이 거의 없는 절은 새 사실(사건 내용·날짜·사람·이미 한 조치·결과)을 만들지 말고, 그 절에 맞는 일반적인 인식·다짐·요청 문장(예: '앞으로 대한민국의 법과 질서를 지키며 성실하게 생활하겠습니다')으로만 쓰세요. 한 일처럼('했습니다', '하고 있습니다') 쓰지 말고 다짐·계획형으로 쓰세요. 대괄호·빈칸 안내문(〔…〕, [작성자 기입])은 쓰지 마세요." + (req.kind === "statement" && req.mode !== "normal" ? " 이 사건에서는 일반 문장도 반성·인정 없이 '사실관계를 성실히 확인하겠다' 수준으로 씁니다." : ""));
  rules.push(`아래는 짧은 입력을 좋은 문단으로 바꾼 예시입니다. 문장을 쓰는 방식만 참고하세요. 예시의 사실과 문장(예: '…다니는 일부터 어려워지고', '상황 자체를 줄이고 있습니다')을 그대로 옮기지 말고, 이 문서의 입력에 맞는 새 문장을 쓰세요.\n${FEWSHOT}`);
  rules.push("분량: 문서 전체 본문 900~1,600자(A4 1~1.5쪽). 절마다 1~3문단.");
  rules.push("출력 형식(절 순서 그대로, 각 절 첫 줄은 [절id]만):\n[절id]\n문단\n\n문단\n[다음 절id]\n문단");
  if (req.variant) rules.push(`다시 쓰기 ${req.variant}회차: 사실은 그대로 두고 문장 표현만 앞과 다르게 쓰세요.`);

  const secs = req.sections.map((s) => `[${s.id}] ${s.title}\n작성 방향: ${SEC_GUIDE[s.id] || ""}\n입력 사실:\n${s.facts.map((f) => `- ${f}`).join("\n")}`).join("\n\n");
  const user = [
    req.context.length ? `[배경 — 문장에 그대로 옮기지 않아도 됨]\n${req.context.map((c) => `- ${c}`).join("\n")}` : "",
    `[작성할 절 — 이 순서대로, 이 절들만]\n${secs}`,
  ].filter(Boolean).join("\n\n");
  return { system: rules.join("\n"), user };
}

/** 모델 출력 → 절별 문단. [id] 머리 줄로 나눈다(모델이 **[id]** 나 ## [id] 로 써도 받는다). */
export function parseOutput(raw: string, ids: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  const text = raw.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/\r/g, "");
  const re = /^[\s#*>]*\[\s*([a-z_]+)\s*\][\s*:]*(.*)$/gm;
  const marks: { id: string; start: number; end: number; rest: string }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) if (ids.includes(m[1])) marks.push({ id: m[1], start: m.index, end: m.index + m[0].length, rest: m[2] });
  marks.forEach((k, i) => {
    const body = (k.rest + "\n" + text.slice(k.end, i + 1 < marks.length ? marks[i + 1].start : text.length)).trim();
    const paras = body.split(/\n\s*\n|\n(?=\S)/).map((p) => p.replace(/^[\s\-*•·]+/, "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim()).filter(Boolean);
    if (paras.length) out[k.id] = (out[k.id] || []).concat(paras);
  });
  return out;
}

// ── 가드 ─────────────────────────────────────────────────────────────────
// LAW-I18N-1201: 천 단위 구분(7,000,000 · 7.000.000(베트남어 등) · 7 000 000)은 한 숫자로 본다 — 입력 언어와 출력 한국어 숫자 대조
export const NUMSEP = /(\d{1,3})((?:[.,\u00a0 ]\d{3})+)(?!\d)|(\d),(\d)/g;
export const numJoin = (_m: string, a?: string, b?: string, c?: string, d?: string) => (a ? a + (b || "").replace(/[.,\u00a0 ]/g, "") : `${c}${d}`);
// 숫자 사이 점(7.000.000·2026.10.03)에서는 문장을 자르지 않는다
export const splitSentences = (p: string) => p.match(/(?:[^.!?。]|\.(?=\d))+[.!?。]?["'”’)]*\s*/g)?.map((s) => s.trim()).filter(Boolean) || [];
const norm = (s: string) => s.replace(/[\s,]/g, "");
const QUAL = /아직|예정|않았|않은|않고|진행 중|진행하고|진행하는|하겠|할 것|계획|일부|협의|받고 있|하고 있|중입니다/;

// 완료·합의·전액 주장 — 입력에도 같은 주장이 있어야 한다
const CLAIMS: { k: string; re: RegExp; src?: RegExp }[] = [
  { k: "합의", re: /합의(하였|했|를 (마쳤|하였|했)|가 (이루어|성립|되었)|서를 (작성|받|썼))/ },
  { k: "변제·배상", re: /(변제|반환|배상|상환|보상)(하였|했|을 (마쳤|완료|하였)|되었|금을 (지급|전달|드렸))|갚았/ },
  { k: "전액", re: /전액|모두 (갚|변제|배상|반환|상환)|완전히 (갚|변제|배상|회복)|남김없이/ },
  { k: "공탁", re: /공탁(하였|했|을 (마쳤|하였|했)|금을 (납부|냈))/ },
  { k: "치료·교육 완료", re: /이수(하였|했|를 마|를 완료)|수료|완치|(치료|교육|상담|프로그램)(을|를)? ?(모두 )?(마쳤|끝냈|끝마쳤|받았|완료)/ },
  { k: "차량 처분 완료", re: /(매각|이전등록|인도|명의 ?이전)(을|를|이|가)? ?(마쳤|마치었|완료|끝났|끝냈|하였|했|되었)|(매각|처분)(함으로써|하여|해서|한 뒤|한 후)|차(량)?(을|를)? (팔았|팔아|처분하였|처분했|넘겼|매각하였|매각했)|소유가 아니|소유권(이|을)? ?(넘|이전)|명의(가|를)? ?(넘|바뀌|이전)/ },
  // src: 입력은 '2026-10-10 배차 제외, 검사 전담 발령'처럼 명사형으로 적히는 일이 많다(LAW-STORE-1201 오탐 수정)
  { k: "직장 조치", re: /(배차|직무|부서|업무|보직)[^.]{0,14}(제외|변경|바뀌|바꾸|전환|이동|배치)(되었|하였|했|었|됐)/, src: /(배차|직무|부서|업무|보직)\s?(에서\s?)?(제외|변경|전환|이동|배치)(?!\s?(예정|검토|협의))|전담\s?발령/ },
  { k: "완료", re: /완료(하였|했|되었|됐|하여|된)|마무리(하였|했|되었)/ },
];
const RESULT_TERMS = /벌금|집행유예|징역|금고|기소유예|선고유예|무혐의|불기소|혐의없음|약식명령|구약식|보호관찰|사회봉사|수강명령|판결|선고|과태료|범칙금|면허 ?(취소|정지)|강제퇴거|출국명령|출국권고/g;
const ADMIT = /반성|뉘우|인정(합니다|하며|하고|하였|했|하는)|범행|저지른|저질렀|잘못(을|했|하였|된 행동|임을)|죄송|사죄|용서|죄를|속죄/g;
const GUARANTEE = /보장|장담|확실(히|하게|합니다)|틀림없|반드시[^.]{0,10}(허가|연장|선처|받아|인정|체류)|(허가|선처|체류|연장|결과|인용|구제)[^.]{0,10}(가능성|확률)|확률|퍼센트|무조건|분명히 (허가|선처)|절대로? (재범|다시)[^.]{0,6}(않을 것을 보장|없을 것)/;
const OVERCLAIM = /완전히 (차단|제거|없|막|해소|사라)|원천(적으로)? ?(차단|봉쇄)|전혀 없(습니다|게)|100 ?%|영원히/;
const VICTIM_CONTACT = /(피해자|피해를 입은 분|상대방)[^.]{0,24}(연락|찾아|만나|방문|전화|문자|메시지|직접 사과|뵙)/;
const FUTURE = /겠|려고|고자|예정|계획|할 것/;
const EMOTION = /눈물|피눈물|목숨|죽을|죽고 싶|애원|살려|무릎|제발|간절히 빌|하늘에 맹세|천벌|평생 (속죄|반성)/g;
const LAWYER = /변호사|법무법인|로펌|변호인/g;
const REL_WORDS = /(?<![가-힣])(어머니|어머님|아버지|아버님|부모님?|엄마|아빠|아내|남편|배우자|아들|딸|자녀|아이들?|형|오빠|누나|언니|남동생|여동생|동생|할머니|할아버지|손자|손녀|장인|장모|시어머니|시아버지|사위|며느리|조카|삼촌|이모|고모|약혼자|여자친구|남자친구)(?=[은는이가을를의와과께에도만님들]|\s|[.,]|$)/g;
const REL_NORM: Record<string, string> = { 어머님: "어머니", 아버님: "아버지", 부모님: "부모", 엄마: "어머니", 아빠: "아버지", 아이들: "아이", 남동생: "동생", 여동생: "동생" };
const ORG_SUFFIX = /([가-힣A-Za-z0-9]{2,15})(병원|의원|클리닉|센터|주식회사|㈜|공장|학교|대학교|교회|성당|경찰서|검찰청|공소청|법원|은행|보험사|사무소|구청|시청|협회|재단|마트|식당|물류|건설|산업|전자|기업)/g;
const GENERIC_ORG_PREFIX = /^(다니는|근무하는|일하는|해당|관할|가까운|지역|인근|동네|직장|회사|저희|우리|제가|같은|이|그|저|이번|정신건강|중독관리|상담|치료|교육|출입국|외국인|대형|종합)$/;
const REL_DATE = /(?<![가-힣])(지난주|지난달|지난해|작년|올해|어제|그제|내일|다음 ?주|다음 ?달|내년|금년|올 ?초|연말)(?![가-힣]{2})/g;
const KO_COUNT = /(?<![가-힣])(두|세|네|다섯|여섯|일곱|여덟|아홉|열|여러)\s?(달|해|번|차례|명|살|시간|주|개월|년)/g;
const MONEY_WORD = /(?:\d|[십백천만억])\s*원(?![가-힣])/g;

export type GuardCtx = { kind: PolishKind; mode: PolishRequest["mode"]; corpus: string };

function hits(re: RegExp, s: string): string[] {
  const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
  return Array.from(s.matchAll(g), (x) => x[0]);
}

/** 한 문장을 검사해 위반 사유 목록을 돌려준다(빈 목록 = 통과) */
export function checkSentence(s: string, g: GuardCtx): string[] {
  const why: string[] = [];
  const C = g.corpus;
  const Cn = norm(C);
  // 숫자·날짜·금액
  const digits = Array.from(s.replace(NUMSEP, numJoin).matchAll(/\d+/g), (x) => x[0]);
  const cDigits = new Set(Array.from(C.replace(NUMSEP, numJoin).matchAll(/\d+/g), (x) => String(+x[0])));
  for (const d of digits) if (!cDigits.has(String(+d))) { why.push(`입력에 없는 숫자(${d})`); break; }
  // 숫자+단위(3년 ≠ 3개월) — 단위가 붙은 수는 입력에도 같은 수·단위가 있어야 한다
  if (!why.length) {
    const U = /(\d+)\s*(년(?!도)|개월|달|주일?|일|시간|분|명|회|번|차례|살|세|km|킬로미터|원|만\s*원)/g;
    const unitN = (u: string) => (u === "킬로미터" ? "km" : u === "달" ? "개월" : u === "세" ? "살" : u === "번" || u === "차례" ? "회" : u.replace(/\s/g, ""));
    const cU = new Set(Array.from(C.replace(NUMSEP, numJoin).matchAll(U), (x) => `${+x[1]}${unitN(x[2])}`));
    // 날짜 표기(2026-10-10, 10-03)는 년·월·일 로 풀어 쓴 것도 인정
    for (const m of C.matchAll(/(?:(\d{4})[-.])?(\d{1,2})[-.](\d{1,2})/g)) { if (m[1]) cU.add(`${+m[1]}년`); cU.add(`${+m[2]}월`); cU.add(`${+m[3]}일`); }
    for (const m of C.matchAll(/(\d+)\s*월/g)) cU.add(`${+m[1]}월`);
    for (const x of s.replace(NUMSEP, numJoin).matchAll(U)) {
      const k = `${+x[1]}${unitN(x[2])}`;
      if (!cU.has(k)) { why.push(`입력에 없는 수치(${x[0].trim()})`); break; }
    }
  }
  for (const w of hits(MONEY_WORD, s)) if (!Cn.includes(norm(w))) { why.push(`입력에 없는 금액(${w})`); break; }
  for (const w of hits(REL_DATE, s)) if (!C.includes(w)) { why.push(`입력에 없는 날짜 표현(${w})`); break; }
  for (const w of hits(KO_COUNT, s)) if (!Cn.includes(norm(w))) { why.push(`입력에 없는 횟수·기간(${w})`); break; }
  // 가족관계 — LAW-STORE-1201: 입력에 자녀(아들·딸·자녀·아이)가 있으면 '아이·자녀'는 같은 사람으로 본다.
  //   반성문에서는 신청인 본인이 그 자녀의 부모이므로 '아버지·어머니·부모'(본인을 가리킴)도 허용.
  const hasChild = /아들|딸|자녀|아이/.test(C);
  for (const w of hits(REL_WORDS, s)) {
    const base = REL_NORM[w] || w;
    if (C.includes(base) || C.includes(w)) continue;
    if (hasChild && /^(아이|아이들|자녀)$/.test(w)) continue;
    if (hasChild && g.kind === "statement" && /^(아버지|아버님|어머니|어머님|부모|부모님|아빠|엄마)$/.test(w)) continue;
    why.push(`입력에 없는 가족관계(${w})`); break;
  }
  // 고유명사(라틴 문자 단어·기관 이름)
  for (const w of hits(/[A-Za-z][A-Za-z0-9&.-]{1,}/g, s)) if (!C.toLowerCase().includes(w.toLowerCase())) { why.push(`입력에 없는 이름(${w})`); break; }
  for (const m of s.matchAll(ORG_SUFFIX)) {
    if (GENERIC_ORG_PREFIX.test(m[1])) continue;
    if (!Cn.includes(norm(m[0])) && !Cn.includes(norm(m[1]))) { why.push(`입력에 없는 기관·회사 이름(${m[0]})`); break; }
  }
  // 처분·판결 결과
  for (const w of hits(RESULT_TERMS, s)) if (!C.includes(w.replace(/\s/g, "")) && !C.includes(w)) { why.push(`입력에 없는 처분 결과(${w})`); break; }
  // 완료·합의·전액 — 입력에 같은 주장이 있어야 하고, 입력이 '일부·예정·진행 중'이면 완료로 쓰면 안 된다
  if (!QUAL.test(s)) {
    for (const c of CLAIMS) {
      if (!c.re.test(s)) continue;
      // 입력 사실은 줄 단위로 따로 적혀 온다 — 줄바꿈도 문장 경계로 본다(다른 줄의 '하고 있'이 섞여 '진행 중'으로 오판하지 않게)
      const src = C.split(/\n+/).flatMap(splitSentences).filter((x) => c.re.test(x) || (!!c.src && c.src.test(x)));
      const unq = src.some((x) => !QUAL.test(x));
      if (!unq) { why.push(src.length ? `입력은 '일부·진행 중·예정'인데 완료처럼 씀(${c.k})` : `입력에 없는 ${c.k} 표현`); break; }
    }
  }
  // 수사·재판 중·다툼 — 인정·반성 문장 금지(고객이 직접 쓴 낱말은 허용)
  if (g.kind === "statement" && g.mode !== "normal") for (const w of hits(ADMIT, s)) if (!C.includes(w)) { why.push(`다툼·수사 중 인정 표현(${w})`); break; }
  if (GUARANTEE.test(s)) why.push("확률·보장 표현");
  if (OVERCLAIM.test(s) && !OVERCLAIM.test(C)) why.push("과장·단정 표현");
  if (/%/.test(s) && !/%/.test(C)) why.push("입력에 없는 수치(%)");
  if (VICTIM_CONTACT.test(s) && (FUTURE.test(s) || !VICTIM_CONTACT.test(C))) why.push("피해자 연락 언급");
  for (const w of hits(EMOTION, s)) if (!C.includes(w)) { why.push(`과장된 감정 표현(${w})`); break; }
  for (const w of hits(LAWYER, s)) if (!C.includes(w)) { why.push(`입력에 없는 표현(${w})`); break; }
  if (/\{(?!신청인\}|탄원인\})[^}]*\}|\[(연락처|등록번호|메일|여권번호)\]/.test(s)) why.push("자리표시자 오류");
  if (g.kind === "statement" && s.includes("{신청인}")) why.push("반성문은 본인 1인칭이어야 함");
  // 한국어 문장 속에 섞인 외국 문자(한자·가나·키릴·태국·아랍 등) — 입력에 없으면 표시
  for (const w of hits(/[\u3040-\u30ff\u3400-\u9fff\u0400-\u04ff\u0e00-\u0e7f\u0600-\u06ff]+/g, s)) if (!C.includes(w)) { why.push(`섞인 외국 문자(${w})`); break; }
  const letters = s.replace(/[\s\d\p{P}\p{S}]/gu, "").replace(/신청인|탄원인/g, "");
  if (letters.length >= 4 && (letters.match(/[가-힣]/g) || []).length / letters.length < 0.6) why.push("한국어가 아닌 문장");
  return why;
}

function bigrams(s: string) { const t = norm(s); const o = new Set<string>(); for (let i = 0; i < t.length - 1; i++) o.add(t.slice(i, i + 2)); return o; }
function sim(a: string, b: string) { const A = bigrams(a), B = bigrams(b); if (!A.size || !B.size) return 0; let n = 0; A.forEach((x) => { if (B.has(x)) n++; }); return n / (A.size + B.size - n); }

/**
 * 절별 출력 검사 → 위반 문장은 빼고 같은 절 기본 서식 문장 중 가장 비슷한 것으로 바꾼다(없으면 제거).
 * 입력 사실의 숫자(날짜·금액)가 출력에서 빠졌으면 그 기본 문장을 덧붙인다(누락 보완).
 * 출력이 없는 절은 기본 서식 문장 그대로(base) 둔다.
 */
export function guardOutput(req: PolishRequest, parsed: Record<string, string[]>): { sections: Record<string, OutPara[]>; flagged: number } {
  const corpus = [...req.context, ...req.sections.flatMap((s) => s.facts)].join("\n");
  const g: GuardCtx = { kind: req.kind, mode: req.mode, corpus };
  const out: Record<string, OutPara[]> = {};
  let flagged = 0;
  for (const sec of req.sections) {
    const baseSents = sec.facts.flatMap(splitSentences);
    const paras = parsed[sec.id];
    if (!paras || !paras.length) {
      out[sec.id] = sec.facts.map((t) => ({ text: t, base: true, check: ["AI 문장 없음 — 기본 서식"] }));
      flagged++;
      continue;
    }
    const used = new Set<string>();
    const res: OutPara[] = [];
    for (const p of paras) {
      const kept: string[] = [];
      const reasons: string[] = [];
      for (const s of splitSentences(p)) {
        const why = checkSentence(s, g);
        if (!why.length) { kept.push(s); continue; }
        reasons.push(...why);
        let best = "", bs = 0;
        for (const b of baseSents) { if (used.has(b)) continue; const v = sim(s, b); if (v > bs) { bs = v; best = b; } }
        if (best && bs >= 0.2) { kept.push(best); used.add(best); }
      }
      if (kept.length) res.push(reasons.length ? { text: kept.join(" "), check: Array.from(new Set(reasons)) } : { text: kept.join(" ") });
      else if (reasons.length && res.length) res[res.length - 1].check = Array.from(new Set([...(res[res.length - 1].check || []), ...reasons]));
      else if (reasons.length) res.push({ text: sec.facts[0] || "", base: true, check: Array.from(new Set(reasons)) });
      if (reasons.length) flagged++;
    }
    // 누락 보완: 입력의 숫자(날짜·기한)가 출력 절에서 빠지면 기본 문장을 덧붙인다
    const outDigits = new Set(Array.from(res.map((r) => r.text).join(" ").replace(NUMSEP, numJoin).matchAll(/\d+/g), (x) => String(+x[0])));
    for (const b of baseSents) {
      // 날짜·기한·금액만 누락 보완 대상(‘1명’ 같은 수는 문장에서 자연스럽게 빠질 수 있다)
      const ds = Array.from(b.replace(NUMSEP, numJoin).matchAll(/(\d+)\s*(?=년|월|일|원|만\s*원|개월|-\d)|(?<=-)(\d+)/g), (x) => String(+(x[1] || x[2])));
      if (ds.length && ds.some((d) => !outDigits.has(d)) && !used.has(b)) { res.push({ text: b, base: true, check: ["AI 문장에서 빠진 날짜·숫자를 기본 문장으로 보완"] }); ds.forEach((d) => outDigits.add(d)); flagged++; }
    }
    out[sec.id] = res.length ? res : sec.facts.map((t) => ({ text: t, base: true, check: ["AI 문장 없음 — 기본 서식"] }));
  }
  return { sections: out, flagged };
}

// ── LAW-I18N-1201 다국어 (보스 msg 8758) ─────────────────────────────────────
/** 외국어 입력: 모델이 [src_ko] 절에 입력 사실을 줄마다 한국어로 그대로 옮기게 한다 → 가드 말뭉치(원문 + 옮김)로 쓴다. */
export const SRC_KO = "src_ko";
export function srcKoRule(langName: string): string {
  return `15. 입력 사실은 ${langName}(으)로 적혀 있습니다. 출력 맨 앞에 [${SRC_KO}] 절을 두고, 입력 사실을 한 줄에 하나씩 '- ' 로 시작해 뜻만 그대로 한국어로 옮기세요(덧붙이거나 빼지 말 것, 숫자·날짜는 그대로). 그 다음 절들은 이 옮긴 사실만 근거로 씁니다.`;
}
/** 옮긴 줄 중 원문에 없는 숫자가 들어간 줄은 버린다(입력 언어의 사실과 대조) */
export function crossCheckSrc(lines: string[], original: string): { ok: string[]; dropped: string[] } {
  const nums = new Set(Array.from(original.replace(NUMSEP, numJoin).matchAll(/\d+/g), (x) => String(+x[0])));
  const ok: string[] = [], dropped: string[] = [];
  for (const l of lines) {
    const ds = Array.from(l.replace(NUMSEP, numJoin).matchAll(/\d+/g), (x) => String(+x[0]));
    (ds.every((d) => nums.has(d)) ? ok : dropped).push(l);
  }
  return { ok, dropped };
}

/** 문단 번역(한국어 제출본 ↔ 사용자 언어 확인본). dir=ko2x: 한국어→lang, x2ko: lang→한국어(사용자가 번역본을 고쳤을 때 제출본 문단 다시 쓰기) */
export type TrDir = "ko2x" | "x2ko";
export type TrRequest = { kind: PolishKind; dir: TrDir; lang: string; langName: string; paras: { id: string; text: string }[] };
export type TrPara = { id: string; text: string; check?: string[] };
export function buildTranslatePrompt(r: TrRequest): { system: string; user: string } {
  const from = r.dir === "ko2x" ? "Korean" : r.langName;
  const to = r.dir === "ko2x" ? r.langName : "Korean";
  const docName = r.kind === "statement" ? "a personal statement (반성문) written by a foreign resident" : r.kind === "petition" ? "a petition letter (탄원서) written by an acquaintance of a foreign resident" : "a document checklist";
  const rules = [
    `You translate ${docName} for a Korean immigration offense review (사범심사).`,
    `Translate each numbered item from ${from} into ${to}.`,
    "Rules:",
    "1. Faithful translation only. Do not add, remove, soften or strengthen any fact, date, number, amount, name, relationship, status (planned / ongoing / done) or admission. Keep every number and date exactly.",
    "2. Keep placeholders such as {신청인}, {탄원인}, [가림], 〔…〕 exactly as they are.",
    "3. Keep the same number of items, in the same order. Never merge or split items. Keep line breaks inside an item.",
    r.dir === "ko2x"
      ? "4. The reader is the applicant who wants to understand what the Korean document says. Use plain, natural language. For Korean official document names and agency names, write the translation followed by the Korean name in parentheses, e.g. \"Family Relationship Certificate (가족관계증명서)\"."
      : "4. Write polite, formal Korean suitable for a document submitted to a Korean immigration office (합니다체, 1st person '저는' for a personal statement). Do not add explanations.",
    "5. Output only the items, each starting on a new line with its tag, exactly like: [1] translated text",
  ];
  const user = r.paras.map((p, i) => `[${i + 1}] ${p.text}`).join("\n\n");
  return { system: rules.join("\n"), user };
}
export function parseNumbered(raw: string, n: number): (string | undefined)[] {
  const text = raw.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/\r/g, "");
  const out: (string | undefined)[] = Array(n).fill(undefined);
  const re = /^[\s*#>]*\[(\d{1,3})\]\s?/gm;
  const marks: { i: number; at: number; end: number }[] = [];
  for (const m of text.matchAll(re)) marks.push({ i: +m[1] - 1, at: m.index!, end: m.index! + m[0].length });
  marks.forEach((m, k) => {
    if (m.i < 0 || m.i >= n || out[m.i] !== undefined) return;
    const body = text.slice(m.end, k + 1 < marks.length ? marks[k + 1].at : undefined).trim();
    if (body) out[m.i] = body;
  });
  return out;
}
/** 번역 검사: 원문에 없는 숫자가 생기면 표시, 자리표시자가 빠지면 표시. x2ko 는 한국어 비율도 본다. */
export function guardTranslation(src: string, out: string, dir: TrDir): string[] {
  const why: string[] = [];
  const nums = (s: string) => Array.from(s.replace(NUMSEP, numJoin).matchAll(/\d+/g), (x) => String(+x[0]));
  const sN = new Set(nums(src));
  const extra = nums(out).filter((d) => !sN.has(d));
  if (extra.length) why.push(`원문에 없는 숫자(${extra[0]})`);
  for (const ph of ["{신청인}", "{탄원인}", "[가림]"]) if (src.includes(ph) && !out.includes(ph)) { why.push("이름 자리 빠짐"); break; }
  if (dir === "x2ko") {
    const letters = out.replace(/[\s\d\p{P}\p{S}]/gu, "").replace(/신청인|탄원인/g, "");
    if (letters.length >= 4 && (letters.match(/[가-힣]/g) || []).length / letters.length < 0.6) why.push("한국어가 아닌 문장");
    if (GUARANTEE.test(out)) why.push("확률·보장 표현");
  }
  return why;
}
