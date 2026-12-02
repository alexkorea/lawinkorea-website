"use client";
// LAW-JURIS-1201 A·C·D (보스 msg 8797·8799·8803·8805) — 1단계 '갖고 있는 서류 먼저 올리기(선택)'.
//  · 여러 파일 한꺼번에(사진·PDF, 최대 20개, 신분증 사진은 최대 6장). 장별 썸네일·종류·순서·지우기.
//  · 종류는 규칙으로 자동 분류, 모호하면 사용자가 고른다. 같은 종류(판결문 등)는 올린 순서대로 이어 붙여 한 문서로 읽는다.
//  · 신분증(앞면·뒷면·여권)은 장별 결과를 하나의 확인표로 합친다. 뒷면 체류지(가장 마지막 줄) → 관할 출입국.
//  · 파일·읽은 글자는 이 화면 메모리에만 — 서버 전송 0, 저장 0. [모두 지우기]로 바로 해제.
//  · 자동 확정 없음: 항목마다 맞음/고침/버림을 고른 것만 반영(onApply).
import { useEffect, useMemo, useRef, useState } from "react";
import type { Extracted } from "../../lib/review-prep/upload/extract";
import { maskTail, maskSensitive } from "../../lib/review-prep/upload/mask";
import { classify, kindCands, parseArcBack, stageFromOrder, showValue, KIND_LABEL, KIND_ORDER, ID_KINDS, MERGE_KINDS, type DocKind, type KCand } from "../../lib/review-prep/upload/classify";
import { idCandidates } from "../../lib/review-prep/upload/parse-id";
import { parseJudgment } from "../../lib/review-prep/upload/parse-judgment";
import { findJurisdiction, areaLabel, officeById, OFFICES, UNKNOWN_NOTE } from "../../lib/review-prep/juris";
import type { IntakeOut } from "../../lib/review-prep/intake";
import { t, N_, getLang } from "../../lib/review-prep/i18n";

const MAX_FILES = 20;
const MAX_ID = 6;
type Choice = "ok" | "edit" | "drop";
type F = { uid: string; name: string; size: number; status: "queued" | "reading" | "done" | "error"; kind?: DocKind; sure?: boolean; ranked?: DocKind[]; text?: string; idText?: string; preview?: string; method?: Extracted["method"]; pages?: number; err?: string; file?: File };
type Group = { gk: string; title: string; dTitle: string; kinds: DocKind[]; files: F[]; cands: KCand[]; masked?: string; maskInfo?: string; officeOpts?: string[]; unknownArea?: string };

const ERR: Record<string, string> = {
  too_big: N_("파일이 너무 큽니다(25MB 까지)."),
  bad_type: N_("PDF 또는 사진 파일(JPG·PNG 등)만 올릴 수 있습니다."),
  image_decode: N_("이 사진 형식을 열지 못했습니다. JPG·PNG 로 바꿔 올려 주세요(아이폰 HEIC 는 '호환성 우선'으로 찍거나 스크린샷)."),
  ocr_load: N_("글자 인식 도구를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요."),
};
const EXAMPLES = N_("외국인등록증(앞·뒷면)·여권, 판결문·약식명령·처분결과 통지서·불송치 결정 통지서, 출입국 출석요구서·보완요청서·처분서, 교육 이수증·예약 확인, 재직·사업자·재학증명서, 가족관계증명서·자녀 재학증명서, 자동차 매매계약서·등록원부, 보험금 지급 확인, 합의서, 자원봉사·기부 확인서");
const ID_LABELS: Record<string, string> = { nameEn: N_("성명(영문)"), nameKo: N_("성명(한글)"), nationality: N_("국적"), birth: N_("생년월일"), sex: N_("성별"), arcNo: N_("외국인등록번호"), passportNo: N_("여권번호"), stayStatus: N_("체류자격"), stayPeriod: N_("체류기간") };

let seq = 0;
export function DocIntake(props: {
  page: "prep" | "stmt" | "pet";
  onApply: (o: IntakeOut) => string | void;
  onSkip: () => void;
  /** 앞 단계(다른 화면)에서 이미 채운 것 한 줄 */ // i18n-ignore
  already?: React.ReactNode;
  selfName?: string;
}) {
  const [files, setFiles] = useState<F[]>([]);
  const [busy, setBusy] = useState("");
  const [ratio, setRatio] = useState<number | undefined>();
  const [note, setNote] = useState("");
  const [choice, setChoice] = useState<Record<string, Choice>>({});
  const [edit, setEdit] = useState<Record<string, string>>({});
  const [reveal, setReveal] = useState<Record<string, boolean>>({});
  const [applied, setApplied] = useState("");
  const [wiped, setWiped] = useState(false);
  const [addr, setAddr] = useState(""); // 직접 입력 주소 — 메모리만
  const inputRef = useRef<HTMLInputElement>(null);
  const cancel = useRef({ cancelled: false });
  const running = useRef(false);
  // 마운트마다 새 취소 표지(개발 모드 StrictMode 의 마운트→해제→마운트에서 앞의 '취소'가 남지 않게), 떠나면 진행 중 읽기 중단
  useEffect(() => { cancel.current = { cancelled: false }; running.current = false; return () => { cancel.current.cancelled = true; running.current = false; }; }, []);

  function wipe() {
    cancel.current.cancelled = true;
    cancel.current = { cancelled: false };
    running.current = false;
    if (inputRef.current) inputRef.current.value = "";
    setFiles([]); setChoice({}); setEdit({}); setReveal({}); setApplied(""); setBusy(""); setRatio(undefined); setNote(""); setAddr("");
    setWiped(true);
  }

  function add(list: FileList | null) {
    if (!list?.length) return;
    setWiped(false); setApplied("");
    const arr = Array.from(list);
    const room = MAX_FILES - files.length;
    const take = arr.slice(0, Math.max(0, room));
    setNote(arr.length > take.length ? t("한 번에 최대 {max}개까지 올릴 수 있습니다. {n}개는 올리지 않았습니다.", { max: MAX_FILES, n: arr.length - take.length }) : "");
    const nf: F[] = take.map((f) => ({ uid: `f${++seq}`, name: f.name, size: f.size, status: "queued", file: f }));
    setFiles((x) => [...x, ...nf]);
    if (inputRef.current) inputRef.current.value = "";
  }

  // 차례대로 읽는다(동시에 여러 OCR 을 돌리면 휴대폰이 멈춘다)
  useEffect(() => {
    if (running.current) return;
    const next = files.find((f) => f.status === "queued");
    if (!next) return;
    running.current = true;
    const sig = cancel.current;
    (async () => {
      setFiles((x) => x.map((f) => (f.uid === next.uid ? { ...f, status: "reading" } : f)));
      setBusy(t("{name} 읽는 중", { name: next.name }));
      try {
        const { extractFile } = await import("../../lib/review-prep/upload/extract");
        const onP = (m: string, r?: number) => { if (!sig.cancelled) { setBusy(`${next.name} — ${m}`); setRatio(r); } };
        let ex = await extractFile(next.file!, "judgment", onP, sig);
        if (sig.cancelled) return;
        // 개발 서버 전용 진단(프로덕션 빌드에서는 빠진다)
        if (process.env.NODE_ENV !== "production" && /[?&]ocrdebug=1/.test(location.search)) { const w = window as unknown as { __rpOcrs?: Record<string, string> }; (w.__rpOcrs ||= {})[next.name] = ex.text; }
        let c = classify(ex.text);
        let idText: string | undefined;
        // 신분증으로 보이면 영문·MRZ 를 함께 읽는 방식으로 한 번 더
        if (c.kind === "arc" || c.kind === "passport" || /외\s*국\s*인\s*등\s*록\s*증|RESIDENCE|PASSPORT|P<|\d{6}\s*-\s*[5-8]\d{6}/i.test(ex.text)) { // i18n-ignore
          const ex2 = await extractFile(next.file!, "id", onP, sig);
          if (sig.cancelled) return;
          idText = ex2.text;
          const c2 = classify(ex.text + "\n" + ex2.text);
          if (c2.kind === "arc" || c2.kind === "passport") { c = c2; ex = { ...ex2, text: ex.text }; }
        }
        const idCount = files.filter((f) => f.uid !== next.uid && f.kind && ID_KINDS.includes(f.kind)).length;
        const overId = ID_KINDS.includes(c.kind) && idCount >= MAX_ID;
        setFiles((x) => x.map((f) => (f.uid === next.uid ? { ...f, file: undefined, status: overId ? "error" : "done", err: overId ? t("신분증 사진은 최대 {n}장까지입니다. 이 장은 읽지 않았습니다.", { n: MAX_ID }) : undefined, text: overId ? undefined : ex.text, idText: overId ? undefined : idText, kind: c.kind, sure: c.sure, ranked: c.ranked.map((r) => r.kind), preview: ex.preview, method: ex.method, pages: ex.pages } : f)));
      } catch (e) {
        if (sig.cancelled) return;
        const code = (e as Error).message;
        setFiles((x) => x.map((f) => (f.uid === next.uid ? { ...f, file: undefined, status: "error", err: ERR[code] ? t(ERR[code]) : t("이 파일을 읽지 못했습니다. 다른 파일로 올리거나 직접 입력해 주세요.") } : f)));
      } finally {
        if (!sig.cancelled) { running.current = false; setBusy(""); setRatio(undefined); }
      }
    })();
  }, [files]);

  const setKind = (uid: string, k: DocKind) => { setFiles((x) => x.map((f) => (f.uid === uid ? { ...f, kind: k, sure: true } : f))); setApplied(""); };
  const move = (uid: string, d: number) => setFiles((x) => { const i = x.findIndex((f) => f.uid === uid); const j = i + d; if (i < 0 || j < 0 || j >= x.length) return x; const y = [...x]; [y[i], y[j]] = [y[j], y[i]]; return y; });
  const del = (uid: string) => { setFiles((x) => x.filter((f) => f.uid !== uid)); setApplied(""); };

  const ready = files.filter((f) => f.status === "done" && f.kind && f.sure);
  const undecided = files.filter((f) => f.status === "done" && !f.sure);
  const idName = useMemo(() => {
    const idTxt = ready.filter((f) => f.kind === "arc" || f.kind === "passport").map((f) => f.idText || f.text || "").join("\n");
    const l = idTxt ? idCandidates(idTxt).list : [];
    return l.find((c) => c.key === "nameKo")?.value || l.find((c) => c.key === "nameEn")?.value || props.selfName;
  }, [ready.map((f) => f.uid + f.kind).join(","), props.selfName]); // eslint-disable-line react-hooks/exhaustive-deps

  // 직접 입력 주소 → 관할(브라우저 안 계산)
  const addrRes = useMemo(() => (addr.trim() ? findJurisdiction(addr) : null), [addr]);

  // 확인표 묶음 만들기
  const groups = useMemo<Group[]>(() => {
    const out: Group[] = [];
    const byKind = (k: DocKind) => ready.filter((f) => f.kind === k);
    // 1) 신분증 — 여권 MRZ 값이 먼저, 등록증 번호·체류는 등록증에서
    const idf = ready.filter((f) => f.kind === "arc" || f.kind === "passport");
    const back = byKind("arc_back");
    if (idf.length || back.length || addrRes) {
      const cands: KCand[] = [];
      const seen: Record<string, { v: string; note?: string }> = {};
      const order = [...idf.filter((f) => f.kind === "passport"), ...idf.filter((f) => f.kind === "arc")];
      for (const f of order) {
        for (const c of idCandidates(f.idText || f.text || "").list) {
          if (!c.value) continue;
          if (!seen[c.key]) seen[c.key] = { v: c.value, note: c.note };
          else if (seen[c.key].v !== c.value) seen[c.key].note = `${seen[c.key].note || ""} · ${t("다른 서류 값 '{v}' — 대조해 주세요", { v: c.value })}`;
        }
      }
      for (const k of Object.keys(ID_LABELS)) if (seen[k]) cands.push({ key: `id.${k}`, label: ID_LABELS[k], value: seen[k].v, note: seen[k].note, secret: k === "arcNo" ? "arc" : k === "passportNo" ? "passport" : undefined });
      // 뒷면: 가장 마지막(최신) 체류지
      let officeOpts: string[] | undefined;
      let unknownArea: string | undefined;
      const backText = back.map((f) => f.text || "").join("\n");
      const latest = backText ? parseArcBack(backText) : { latest: "", rows: 0 };
      const src = latest.latest ? latest.latest : "";
      const jr = src ? findJurisdiction(src) : null;
      if (src) cands.push({ key: "area", label: N_("체류지(뒷면 가장 마지막 줄 — 시·도~구까지만)"), value: jr && jr.status !== "unknown" ? areaLabel(jr.status === "ok" ? jr.area : jr.area) || src : src, note: latest.rows > 1 ? t("체류지 {n}줄 중 가장 최근 것", { n: latest.rows }) : undefined });
      if (jr?.status === "ok") cands.push({ key: "office", label: N_("관할 출입국·외국인관서(제출처 후보)"), value: jr.office.id, note: `${jr.office.addr} · ${jr.office.tel}` });
      else if (jr?.status === "choose") { officeOpts = jr.options.map((o) => o.office.id); cands.push({ key: "office", label: N_("관할 출입국·외국인관서(제출처 후보)"), value: "", note: N_("같은 이름의 시·군·구가 두 곳에 있습니다 — ‘고침’에서 고르세요") }); }
      else if (back.length) unknownArea = src || t("(체류지를 읽지 못함)");
      if (idf.length || back.length) out.push({ gk: "id", title: N_("외국인등록증·여권(합친 결과)"), dTitle: t("외국인등록증·여권(합친 결과)"), kinds: [...new Set([...idf, ...back].map((f) => f.kind!))], files: [...idf, ...back], cands, officeOpts, unknownArea });
    }
    // 2) 판결문 등 — 같은 종류는 순서대로 합친다
    for (const k of KIND_ORDER) {
      if (ID_KINDS.includes(k)) continue;
      const fs = byKind(k);
      if (!fs.length) continue;
      const merge = MERGE_KINDS.includes(k);
      const parts = merge ? [fs] : fs.map((f) => [f]);
      parts.forEach((part, pi) => {
        const text = part.map((f) => f.text || "").join("\n\n");
        const gk = `${k}${merge ? "" : `#${pi}`}`;
        const title = `${KIND_LABEL[k]}${part.length > 1 ? ` (${part.length}장을 올린 순서대로 합침)` : !merge && fs.length > 1 ? ` ${pi + 1}` : ""}`; // i18n-ignore — 한국어 출처 이름(src 로 저장)
        const dTitle = `${t(KIND_LABEL[k])}${part.length > 1 ? ` ${t("({n}장을 올린 순서대로 합침)", { n: part.length })}` : !merge && fs.length > 1 ? ` ${pi + 1}` : ""}`;
        if (k === "judgment") {
          const r = parseJudgment(text, { selfName: idName });
          const cands: KCand[] = r.fields.map((f) => ({ key: `j.${f.key}`, label: f.label, value: f.value, note: f.note || (f.key === "facts" ? N_("판결이 인정한 사실입니다. 본인이 인정하는 사실과 따로 표시됩니다.") : undefined), long: f.key === "facts" || f.key === "order" }));
          const order = r.fields.find((f) => f.key === "order")?.value || "";
          const st = stageFromOrder(order);
          if (st) cands.unshift({ key: "a.stage", label: N_("형사절차 결과(주문에서)"), value: st, note: N_("판결 주문에 적힌 형") });
          if (st === "fine") cands.splice(1, 0, { key: "a.fine_route", label: N_("벌금이 정해진 방식"), value: "court" });
          const fd = /(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(r.fields.find((f) => f.key === "final")?.value || r.fields.find((f) => f.key === "date")?.value || "");
          if (fd) cands.splice(st ? 1 : 0, 0, { key: "a.outcome_date", label: N_("판결이 나온 날(확정일 우선)"), value: `${fd[1]}-${fd[2].padStart(2, "0")}-${fd[3].padStart(2, "0")}` });
          const s = r.stats;
          const mi = [s.ids && t("등록번호 {n}곳", { n: s.ids }), s.names.length && t("이름 {n}명", { n: s.names.length }), s.addrs && t("주소 {n}곳", { n: s.addrs }), s.phones && t("연락처 {n}곳", { n: s.phones })].filter(Boolean).join(", ");
          out.push({ gk, title, dTitle, kinds: [k], files: part, cands, masked: r.masked, maskInfo: mi ? t("자동으로 가린 것: {list}", { list: mi }) : undefined });
        } else {
          const cands = kindCands(k, text).map((c) => ({ ...c, key: `a.${c.key}` }));
          out.push({ gk, title, dTitle, kinds: [k], files: part, cands, masked: k === "other" ? maskSensitive(text, { selfName: idName }).text.slice(0, 3000) : undefined });
        }
      });
    }
    return out;
  }, [ready.map((f) => `${f.uid}:${f.kind}`).join(","), idName, addrRes, getLang()]); // eslint-disable-line react-hooks/exhaustive-deps

  const ck = (g: Group, c: KCand) => `${g.gk}|${c.key}`;
  const allCands = groups.flatMap((g) => g.cands.map((c) => ({ g, c })));
  const picked = allCands.filter(({ g, c }) => ["ok", "edit"].includes(choice[ck(g, c)] || ""));
  const decided = allCands.filter(({ g, c }) => choice[ck(g, c)]).length;
  const addrOk = addrRes?.status === "ok";

  function apply() {
    const o: IntakeOut = { kinds: [...new Set(ready.map((f) => f.kind!))], id: {}, judgment: {}, answers: {}, src: {} };
    for (const { g, c } of allCands) {
      const ch = choice[ck(g, c)];
      if (ch !== "ok" && ch !== "edit") continue;
      const v = (ch === "edit" ? edit[ck(g, c)] ?? c.value : c.value).trim();
      if (!v) continue;
      const [ns, key] = [c.key.slice(0, c.key.indexOf(".")), c.key.slice(c.key.indexOf(".") + 1)];
      if (g.gk === "id" && c.key === "area") o.area = v;
      else if (g.gk === "id" && c.key === "office") { o.officeId = v; o.src._office = N_("외국인등록증 뒷면 체류지"); }
      else if (ns === "id") o.id[key] = v;
      else if (ns === "j") o.judgment[key] = v;
      else if (ns === "a" && key === "_office") { o.officeId = v; o.src._office = g.title.replace(/ \(.*$/, ""); }
      else if (ns === "a") { o.answers[key] = v; o.src[key] = g.title.replace(/ \(.*$/, ""); }
    }
    // 직접 입력 주소로 찾은 관할(사용자가 [이 관서로] 눌렀을 때만 choice 에 들어간다)
    if (!o.officeId && choice["addr|office"] === "ok" && addrOk) { o.officeId = addrRes.office.id; o.area = areaLabel(addrRes.area); o.src._office = N_("직접 입력한 주소"); }
    const msg = props.onApply(o);
    setApplied(msg || t("확인한 {n}개 항목을 반영했습니다.", { n: picked.length }));
  }

  const show = (c: KCand, k: string) => {
    if (c.key === "office" || c.key === "a._office") return t(officeById(c.value)?.name || "");
    if (c.secret && !reveal[k]) return maskTail(c.value, c.secret);
    return t(showValue(c.key.replace(/^[a-z]+\./, ""), c.value));
  };
  const reading = files.some((f) => f.status === "queued" || f.status === "reading");

  return (
    <section className="rp-card rp-imp" id="rp-intake" data-rp="intake">
      <h2 style={{ marginTop: 0 }}>{t("1단계 — 갖고 있는 서류 먼저 올리기(선택)")}</h2>
      <p className="rp-help">{t("서류를 먼저 올리면 읽은 값으로 {what}를 미리 채우고, 빈칸만 입력하면 됩니다. 사진·PDF 를 한꺼번에 최대 {max}개까지 올릴 수 있습니다.", { what: props.page === "stmt" ? t("제출처·본인 정보·판결 정보") : props.page === "pet" ? t("신청인 이름과 판결 요지") : t("상황·형사절차 결과·조치 상태와 관할 출입국"), max: MAX_FILES })}</p>
      <p className="rp-small" data-rp="intake-examples">{t("예: {list}", { list: t(EXAMPLES) })}</p>
      {props.already}
      <p className="rp-banner info" data-rp="local-only"><b>{t("파일은 서버로 보내지 않습니다.")}</b> {t("이 기기의 브라우저 안에서만 글자를 읽고, 파일과 읽은 글자는 저장하지 않습니다. 새로고침하거나 [모두 지우기]를 누르면 바로 사라집니다.")}</p>
      <div className="rp-btns" style={{ marginTop: 0 }}>
        <label className="rp-btn" style={{ cursor: reading ? "progress" : "pointer" }}>
          {t("서류 고르기·찍기(여러 개)")}
          <input ref={inputRef} type="file" multiple data-rp="intake-files" accept="application/pdf,image/*" style={{ position: "absolute", width: 1, height: 1, opacity: 0, overflow: "hidden" }} onChange={(e) => add(e.target.files)} />
        </label>
        {files.length > 0 && <button type="button" className="rp-btn warn" onClick={wipe} data-rp="intake-wipe">{t("모두 지우기")}</button>}
      </div>
      <p style={{ margin: "4px 0 0" }}><button type="button" className="rp-linkbtn" onClick={props.onSkip} data-rp="intake-skip">{t("서류 없이 직접 입력하기")}</button></p>
      {note && <p className="rp-banner warn" role="alert">{note}</p>}
      {busy && <p className="rp-banner info" role="status" data-rp="intake-busy">{busy}{ratio !== undefined ? ` ${Math.round(ratio * 100)}%` : ""}… <span className="rp-small">{t("(사진·스캔은 기기에서 직접 읽어 1장에 1분 안팎 걸릴 수 있습니다)")}</span></p>}
      {wiped && !files.length && <p className="rp-banner ok" role="status" data-rp="wiped">{t("지웠습니다. 올린 파일·미리보기·읽은 글자를 이 화면의 메모리에서 모두 지웠습니다(서버에는 처음부터 보내지 않았습니다).")}</p>}

      {files.length > 0 && (
        <ol className="rp-intake-list" data-rp="intake-list">
          {files.map((f, i) => (
            <li key={f.uid} className="rp-intake-file" data-rp="intake-file" data-kind={f.kind || ""} data-status={f.status}>
              {f.preview ? <img src={f.preview} alt={t("{n}번째 파일 미리보기", { n: i + 1 })} className={"rp-imp-thumb" + (f.kind && ID_KINDS.includes(f.kind) ? " blur" : "")} /> : <span className="rp-intake-ph" aria-hidden>{f.status === "error" ? "!" : "…"}</span>}
              <div className="rp-intake-meta">
                <b>{i + 1}. {f.name}</b>
                <div className="rp-small">{f.status === "queued" ? t("기다리는 중") : f.status === "reading" ? t("읽는 중") : f.status === "error" ? f.err : `${t("{n}쪽", { n: f.pages || 1 })} · ${f.method === "pdf-text" ? t("PDF 글자층") : t("글자 인식")}`}</div>
                {f.status === "done" && (
                  <label className="rp-small" style={{ display: "block", marginTop: 4 }}>
                    {t("문서 종류")}{" "}
                    <select data-rp="kind-select" value={f.sure ? f.kind : ""} onChange={(e) => setKind(f.uid, e.target.value as DocKind)}>
                      {!f.sure && <option value="">{t("— 종류를 골라 주세요 —")}</option>}
                      {[...(f.ranked || []), ...KIND_ORDER.filter((k) => !(f.ranked || []).includes(k))].map((k) => <option key={k} value={k}>{t(KIND_LABEL[k])}</option>)}
                    </select>
                  </label>
                )}
                {f.status === "done" && !f.sure && <p className="rp-small" style={{ color: "#9a3412", margin: "4px 0 0" }} data-rp="kind-ask">{f.kind && f.kind !== "other" ? t("종류를 확실히 알 수 없습니다 — ‘{kind}’ 같습니다. 골라 주세요.", { kind: t(KIND_LABEL[f.kind]) }) : t("종류를 확실히 알 수 없습니다. 골라 주세요.")}</p>}
                <div className="rp-intake-acts">
                  <button type="button" className="rp-linkbtn" disabled={i === 0} onClick={() => move(f.uid, -1)} aria-label={t("{n}번째 파일 위로", { n: i + 1 })}>▲ {t("위로")}</button>
                  <button type="button" className="rp-linkbtn" disabled={i === files.length - 1} onClick={() => move(f.uid, 1)} aria-label={t("{n}번째 파일 아래로", { n: i + 1 })}>▼ {t("아래로")}</button>
                  <button type="button" className="rp-linkbtn" onClick={() => del(f.uid)} data-rp="intake-del">{t("지우기")}</button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      {undecided.length > 0 && <p className="rp-banner warn" data-rp="kind-pending">{t("종류를 고르지 않은 서류 {n}개는 확인표에 나오지 않습니다.", { n: undecided.length })}</p>}

      {groups.length > 0 && (
        <div data-rp="intake-confirm">
          <h3>{t("읽은 내용 확인")}</h3>
          <p className="rp-help">{t("자동으로 읽은")} <b>{t("후보")}</b>{t("입니다. 항목마다")} <b>{t("맞음·고침·버림")}</b>{t("을 골라 주세요. 고르지 않은 항목과 ‘버림’은 반영되지 않습니다. 반영한 답에는 ‘서류에서 읽음’ 표시가 붙고, 다음 화면에서 한 번 더 확인합니다.")}</p>
          {groups.map((g) => (
            <div key={g.gk} className="rp-card" data-group={g.gk} style={{ background: "#fbfcfe" }}>
              <h4 style={{ margin: "0 0 8px" }}>{g.dTitle}</h4>
              {g.maskInfo && <p className="rp-small" data-rp="mask-info">{g.maskInfo}</p>}
              {g.unknownArea && <p className="rp-banner warn" data-rp="juris-unknown">{t("체류지 ‘{area}’", { area: g.unknownArea })} — {t(UNKNOWN_NOTE)}</p>}
              {!g.cands.length && !g.unknownArea && <p className="rp-small" data-rp="no-cands">{t("미리 채울 값은 없습니다. 이 서류는 필요서류 목록에서 ‘보유(올림)’으로 표시됩니다.")}</p>}
              <div className="rp-imp-rows">
                {g.cands.map((c) => {
                  const k = ck(g, c);
                  const off = c.key === "office" || c.key === "a._office";
                  return (
                    <div key={k} className="rp-imp-row" data-field={c.key} data-choice={choice[k] || ""}>
                      <div className="rp-imp-k">{t(c.label)}</div>
                      <div className="rp-imp-v">
                        {c.value ? <span className={c.long ? "long" : ""} data-rp="cand-value">{show(c, k)}</span> : <span className="rp-small">{t("(찾지 못함)")}</span>}
                        {c.secret && c.value && <button type="button" className="rp-linkbtn" onClick={() => setReveal((r) => ({ ...r, [k]: !r[k] }))}>{reveal[k] ? t("가리기") : t("전체 보기")}</button>}
                        {c.note && <div className="rp-small">{t(c.note)}</div>}
                        {choice[k] === "edit" && (off ? (
                          <select aria-label={t("관할 관서 고르기")} data-rp="office-select" value={edit[k] ?? c.value} onChange={(e) => setEdit((x) => ({ ...x, [k]: e.target.value }))}>
                            <option value="">{t("— 관서 고르기 —")}</option>
                            {(g.officeOpts ? OFFICES.filter((o) => g.officeOpts!.includes(o.id)) : OFFICES).map((o) => <option key={o.id} value={o.id}>{t(o.name)}</option>)}
                          </select>
                        ) : c.long ? <textarea aria-label={t("{label} 고치기", { label: t(c.label) })} value={edit[k] ?? c.value} onChange={(e) => setEdit((x) => ({ ...x, [k]: e.target.value }))} />
                          : <input type="text" aria-label={t("{label} 고치기", { label: t(c.label) })} value={edit[k] ?? c.value} onChange={(e) => setEdit((x) => ({ ...x, [k]: e.target.value }))} />)}
                      </div>
                      <div className="rp-imp-ch" role="radiogroup" aria-label={t("{label} 확인", { label: t(c.label) })}>
                        {(["ok", "edit", "drop"] as Choice[]).map((ch) => (
                          <label key={ch} className={"rp-chip" + (ch === "ok" && !c.value ? " off" : "")}>
                            <input type="radio" name={`rp-in-${k}`} data-ch={ch} disabled={ch === "ok" && !c.value} checked={choice[k] === ch} onChange={() => setChoice((x) => ({ ...x, [k]: ch }))} />
                            <span>{ch === "ok" ? t("맞음") : ch === "edit" ? t("고침") : t("버림")}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              {g.masked && (
                <details className="rp-imp-text"><summary>{t("읽은 글자 보기(남의 개인정보는 가림 처리됨)")}</summary><pre data-rp="masked-text">{g.masked}</pre></details>
              )}
            </div>
          ))}
        </div>
      )}

      {props.page !== "pet" && (
        <details className="rp-card" data-rp="addr-box" open={!!addr}>
          <summary><b>{t("등록증 없이 주소로 관할 출입국 찾기(선택)")}</b></summary>
          <p className="rp-help">{t("지금 사는 주소(체류지)를 시·군·구까지만 적어도 됩니다. 주소는 이 브라우저 안에서만 계산하고 서버로 보내거나 저장하지 않습니다.")}</p>
          <div className="rp-q"><label htmlFor="rp-addr">{t("주소")}</label><input id="rp-addr" type="text" autoComplete="off" placeholder={t("예: 경기도 안산시 단원구")} value={addr} onChange={(e) => { setAddr(e.target.value); setChoice((x) => { const y = { ...x }; delete y["addr|office"]; return y; }); }} /></div>
          {addrRes?.status === "ok" && (
            <div className="rp-banner info" data-rp="addr-result">
              <b>{t(addrRes.office.name)}</b> <span className="rp-small">({t("{area} 관할", { area: areaLabel(addrRes.area) })} · {addrRes.office.addr} · {addrRes.office.tel})</span>
              <div className="rp-btns" style={{ margin: "6px 0 0" }}>
                <label className="rp-opt"><input type="checkbox" data-rp="addr-use" checked={choice["addr|office"] === "ok"} onChange={(e) => setChoice((x) => ({ ...x, "addr|office": e.target.checked ? "ok" : "drop" }))} /><span>{t("이 관서를 제출처로 쓰기")}</span></label>
              </div>
            </div>
          )}
          {addrRes?.status === "choose" && (
            <div className="rp-banner warn" data-rp="addr-choose">{t("같은 이름이 두 곳에 있습니다. 시·도까지 적어 주세요:")} {addrRes.options.map((o) => `${o.area.sido} → ${t(o.office.name)}`).join(" / ")}</div>
          )}
          {addrRes?.status === "unknown" && addr.trim().length > 1 && <p className="rp-banner warn" data-rp="addr-unknown">{addrRes.reason === "no_sido" ? t("시·도를 함께 적어 주세요(예: 경기도 안산시).") + " " : ""}{t(UNKNOWN_NOTE)}</p>}
        </details>
      )}

      <div className="rp-btns">
        <button type="button" className="rp-btn" onClick={apply} disabled={!picked.length && choice["addr|office"] !== "ok"} data-rp="intake-apply">{t("확인한 항목 반영하고 다음({n}개)", { n: picked.length + (choice["addr|office"] === "ok" && addrOk ? 1 : 0) })}</button>
        {groups.length > 0 && <span className="rp-small" style={{ alignSelf: "center" }}>{t("{done}/{all}개 확인함", { done: decided, all: allCands.length })}</span>}
      </div>
      {applied && <p className="rp-banner ok" role="status" data-rp="intake-applied">{applied}</p>}
    </section>
  );
}
