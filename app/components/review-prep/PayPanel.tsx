"use client";
// LAW-PAY-1201 — 사범심사 도구 선결제(계좌이체) 화면. 보스 msg 8733~8746·8786.
//  · 가격은 이 도구의 결제 화면에만 표시(사이트 공통 가격 표시 금지 규칙의 보스 승인 예외).
//  · 반성문 0~1부 + 탄원서 N부(작성자 1명당 1부) → 합계 → 입금자명(필수)·전화번호(선택) → 주문번호·4자리 → 입금 계좌 안내.
//  · 승인되면 이 기기에 이용권(주문번호 기준) — 다른 기기에서는 주문번호 + 전화번호 뒷4자리(전화번호를 안 적었으면 입금자명 뒤 숫자 4자리)로 불러오기.
//  · LAW-PAY-1202(보스 9073·9074): 필요서류 목록은 무료가 아니라 반성문·탄원서와 한 묶음(결제 후 함께 제공). 전화번호 선택. 증빙 발행 문구 없음.
//  · 탄원인 화면(write)에서는 이 컴포넌트를 쓰지 않는다(탄원인은 결제와 무관).
import { useCallback, useEffect, useMemo, useState } from "react";
import { COMPANY, officeName, repName, officeKoLine } from "../../lib/constants";
import { t, N_, getLang, LANG_NAME } from "../../lib/review-prep/i18n";
import { loadPayRefs, savePayRefs, payApi, summarize, won, PRICE_FALLBACK, type PayCfg, type PayOrder, type PayRef, type PubOrder } from "../../lib/review-prep/pay";

export const REFUND_TEXT = N_("완성본(Word·PDF)을 내려받은 뒤에는 디지털 콘텐츠 특성상 환불되지 않습니다. 입금 후 완성본을 내려받기 전이라면 사무소로 연락 주시면 환불해 드립니다.");
/** 화면에 띄울 때는 t(REFUND_CONFIRM) */ // i18n-ignore
export const REFUND_CONFIRM = N_("내려받으면 환불되지 않습니다.\n\n완성본(Word·PDF)을 내려받은 뒤에는 디지털 콘텐츠 특성상 이 부수는 환불되지 않습니다. 내려받을까요?");
const STATUS_KO: Record<string, string> = { pending: N_("입금 확인 중"), paid: N_("결제 완료 — 이용권 사용 가능"), review: N_("입금 내용 확인 중(사무소 확인 후 승인)"), cancelled: N_("취소됨") };

export function usePay() {
  const [cfg, setCfg] = useState<PayCfg | null>(null);
  const [orders, setOrders] = useState<PayOrder[]>([]);
  const [loaded, setLoaded] = useState(false);
  const refresh = useCallback(async () => {
    const refs = loadPayRefs();
    const out: PayOrder[] = [];
    const keep: PayRef[] = [];
    for (const r of refs) {
      try { const j = await payApi<{ order: PubOrder }>("status", { orderId: r.id, p4: r.p4 }); out.push({ ...j.order, p4: r.p4 }); keep.push(r); }
      catch (e) { if ((e as { code?: string }).code !== "not_found") keep.push(r); /* 만료·삭제된 주문은 이 기기 목록에서 뺀다 */ } // i18n-ignore
    }
    if (keep.length !== refs.length) savePayRefs(keep);
    setOrders(out); setLoaded(true);
    return out;
  }, []);
  useEffect(() => {
    fetch("/api/review-prep/pay", { cache: "no-store" }).then((r) => r.json()).then(setCfg).catch(() => setCfg({ available: false } as PayCfg));
    void refresh();
  }, [refresh]);
  const summary = useMemo(() => summarize(orders), [orders]);
  // 입금 확인 중이면 20초마다 자동 확인(화면이 보일 때만)
  useEffect(() => {
    if (!summary.waiting.length) return;
    const timer = setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 20_000);
    return () => clearInterval(timer);
  }, [summary.waiting.length, refresh]);
  const add = (r: PayRef) => { const refs = loadPayRefs().filter((x) => x.id !== r.id); savePayRefs([...refs, r]); return refresh(); };
  const forget = (id: string) => { savePayRefs(loadPayRefs().filter((x) => x.id !== id)); return refresh(); };
  return { cfg, orders, loaded, summary, refresh, add, forget };
}
export type PayState = ReturnType<typeof usePay>;

/** 사업자 정보·환불·개인정보 안내(결제 화면 공용) */ // i18n-ignore
export function PayNotices({ keepYears = 5, pendingDays = 14 }: { keepYears?: number; pendingDays?: number }) {
  return (
    <>
      <div className="rp-banner warn" data-rp="refund" role="note">
        <b>{t("환불 안내(결제 전 꼭 읽어 주세요)")}</b>
        <p style={{ margin: "6px 0 0" }}>{t(REFUND_TEXT)}</p>
        <p className="rp-small" style={{ margin: "6px 0 0" }}>{t("부수별로 따집니다 — 아직 쓰지 않은(완성본을 내려받기 전) 부수는 연락 주시면 환불해 드리고, 내려받은 부수는 환불되지 않습니다.")}</p>
      </div>
      <details className="rp-card" data-rp="privacy" open>
        <summary><b>{t("개인정보 수집·이용 안내")}</b></summary>
        <ul style={{ paddingLeft: 20, margin: "6px 0" }}>
          <li>{t("수집 항목: 입금자명, 전화번호(적은 경우만)")}</li>
          <li>{t("이용 목적: 입금 확인, 다른 기기에서 주문 불러오기")}</li>
          <li>{t("보관 기간: 결제 완료 건은 거래 기록 보관을 위해 {y}년, 입금하지 않은 주문은 {d}일 뒤 자동 삭제", { y: keepYears, d: pendingDays })}</li>
          <li>{t("반성문·탄원서 내용은 서버에 저장하지 않습니다(문서는 이 기기에서 만듭니다).")}</li>
        </ul>
        <p className="rp-small" style={{ margin: 0 }}>{t("주문하면 위 목적으로 입금자명과 전화번호(적은 경우)를 보관합니다. 동의하지 않으면 주문하지 않으셔도 됩니다.")}</p>
      </details>
      <div className="rp-small" data-rp="biz-info">
        {/* LAW-L10N-1207B: 외국어 화면은 현지어 상호·대표 + 한국어 공식명 보조 줄 */}
        {t("상호")} {officeName(getLang())} · {t("대표")} {repName(getLang())} · {t("사업자등록번호")} {COMPANY.bizRegNo}<br />
        {t("주소")} {COMPANY.addressKo} · {t("전화")} {COMPANY.phone}
        {officeKoLine(getLang()) && <><br /><span lang="ko" data-ko-official="">{officeKoLine(getLang())}</span></>}
      </div>
    </>
  );
}

function CopyBtn({ text, label }: { text: string; label: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="rp-btn sub" style={{ minHeight: 40, padding: "4px 12px" }} data-rp="copy-account"
      onClick={async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 2500); } catch { prompt(t("길게 눌러 복사하세요"), text); } }}>
      {ok ? t("복사됨") : label}
    </button>
  );
}

function OrderCard({ o, cfg, onCheck, busy }: { o: PayOrder; cfg: PayCfg | null; onCheck: () => void; busy: boolean }) {
  const b = cfg?.bank;
  const acct = b?.account || "";
  return (
    <div className="rp-card rp-order" data-rp="order" data-order-status={o.status}>
      <div className="rp-order-h"><b>{t("주문번호")} {o.orderId}</b> <span className={`rp-chip ${o.status === "paid" ? "ok" : ""}`} data-rp="order-status">{t(STATUS_KO[o.status])}</span></div>
      <dl>
        <dt>{t("부수")}</dt><dd>{[o.stmt ? t("반성문 {n}부", { n: o.stmt }) : "", o.pet ? t("탄원서 {n}부", { n: o.pet }) : ""].filter(Boolean).join(" + ")}</dd>
        <dt>{t("입금액")}</dt><dd data-rp="order-amount"><b>{won(o.amount)}</b> {t("(부가세 포함)")}</dd>
        {o.status !== "paid" && o.status !== "cancelled" && (
          <>
            <dt>{t("입금 계좌")}</dt>
            <dd data-rp="bank">{b?.name} {acct} ({t("예금주")} {b?.holder}) {acct && <CopyBtn text={acct.replace(/-/g, "")} label={t("계좌번호 복사")} />}</dd>
            <dt>{t("입금자명")}</dt>
            <dd><b data-rp="depositor">{o.name}{o.code4}</b> <span className="rp-small">— {t("이름 뒤에 숫자 4자리")} <b>{o.code4}</b>{t("를 꼭 붙여 주세요(자동 확인에 씁니다).")}</span></dd>
          </>
        )}
        {o.status === "paid" && (<><dt>{t("이용권")}</dt><dd>{o.stmt ? (o.stmtUsed ? t("반성문 완성본 받음") : t("반성문 사용 가능")) : ""}{o.stmt && o.pet ? " · " : ""}{o.pet ? t("탄원서 {n}부 중 {k}부 링크 발급", { n: o.pet, k: o.petIssued }) : ""}</dd></>)}
      </dl>
      {(o.status === "pending" || o.status === "review") && (
        <div className="rp-btns" style={{ marginTop: 6 }}>
          <button type="button" className="rp-btn" onClick={onCheck} disabled={busy} data-rp="pay-check">{busy ? t("확인 중…") : t("입금 확인")}</button>
          <span className="rp-small" style={{ alignSelf: "center" }}>{t("입금 확인이 되면 이 화면에서 자동으로 열립니다(20초마다 확인).")} {o.hasPhone === false ? t("다른 기기에서는 주문번호와 입금자명 뒤 숫자 4자리({c})로 불러올 수 있으니 주문번호를 적어 두세요.", { c: o.code4 }) : t("다른 기기에서는 주문번호와 전화번호 뒷4자리로 불러올 수 있습니다.")}</span>
        </div>
      )}
    </div>
  );
}

/** LAW-PAY-1202(보스 9074): 결제 상품 = 한 묶음(반성문 또는 탄원서 + 내 상황 필요서류 목록) — 결제·다운로드 화면 공용 */ // i18n-ignore
export function BundleCard({ paid }: { paid?: boolean }) {
  return (
    <div className="rp-card rp-bundle" data-rp="bundle">
      <b>{paid ? t("결제한 묶음에 들어 있는 것") : t("결제하면 한 묶음으로 받는 것")}</b>
      <ul>
        <li data-rp="bundle-docs">{t("내 사건·상황에 맞는 필요서류 목록(Word·PDF)")}</li>
        <li>{t("반성문 또는 탄원서 완성본(Word·PDF, 초안 표시 없음)과 AI 작성본")}</li>
        {getLang() !== "ko" && <li>{t("같은 내용의 {lang} 확인용 번역본", { lang: LANG_NAME[getLang()] })}</li>}
      </ul>
      <p className="rp-small" style={{ margin: 0 }}>{t("반성문만 사도, 탄원서만 사도 필요서류 목록은 항상 같은 묶음에 들어 있습니다(목록만 따로 받을 수는 없습니다).")}</p>
    </div>
  );
}

/**
 * need: 이 화면에서 필요한 이용권 — "stmt"(반성문) | "pet"(탄원서) // i18n-ignore
 * pending: 형사절차가 아직 진행 중(수사·재판 중) — 결제·완성본 잠금 해제 불가(보스 8764 3) // i18n-ignore
 */
export function PayPanel({ pay, need, pending, defaultPet = 0, id = "rp-pay" }: { pay: PayState; need: "stmt" | "pet"; pending: boolean; defaultPet?: number; id?: string }) {
  const { cfg, summary, orders } = pay;
  const unit = cfg?.price || PRICE_FALLBACK;
  const [open, setOpen] = useState(false);
  const [stmt, setStmt] = useState(need === "stmt" ? 1 : 0);
  const [pet, setPet] = useState(need === "pet" ? Math.max(1, defaultPet) : defaultPet);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const [rId, setRId] = useState("");
  const [rP4, setRP4] = useState("");
  const has = need === "stmt" ? !!summary.stmt : summary.petTotal > 0;
  const qty = stmt + pet;
  // LAW-PAY-1202(보스 9073 2): 전화번호는 선택 — 비우면 통과, 적었으면 형식만 확인
  const phoneOk = !phone.trim() || /^01[016789]-?\d{3,4}-?\d{4}$/.test(phone.trim());
  const showForm = !pending && (open || (!has && !summary.waiting.length));

  async function order() {
    setErr("");
    if (qty < 1) { setErr(t("반성문이나 탄원서를 1부 이상 골라 주세요.")); return; }
    if (!phoneOk) { setErr(t("전화번호를 010-1234-5678 형식으로 적거나 비워 두세요(선택 항목).")); return; }
    if (!name.trim() || /\d/.test(name)) { setErr(t("입금자명(이름)을 숫자 없이 적어 주세요.")); return; }
    setBusy("order");
    try {
      const j = await payApi<{ order: PubOrder; key4?: string }>("create", { stmt, pet, phone: phone.trim(), name: name.trim() });
      await pay.add({ id: j.order.orderId, p4: j.key4 || (phone.trim() ? phone.replace(/\D/g, "").slice(-4) : j.order.code4) });
      setOpen(false);
    } catch (e) {
      const c = (e as { code?: string }).code;
      setErr(c === "bad_phone" ? t("전화번호 형식을 확인해 주세요.") : c === "too_many" ? t("주문이 너무 많습니다. 잠시 뒤 다시 시도해 주세요.") : c === "unavailable" ? t("지금은 결제 기능을 쓸 수 없습니다(검수용 미리보기에서만 동작).") : t("주문을 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요."));
    }
    setBusy("");
  }
  async function restore() {
    setErr("");
    const id = rId.trim().toUpperCase();
    if (!/^RP-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(id) || !/^\d{4}$/.test(rP4)) { setErr(t("주문번호(RP-XXXX-XXXX)와 확인 숫자 4자리(전화번호 뒷4자리, 전화번호를 안 적었으면 입금자명 뒤 숫자)를 적어 주세요.")); return; }
    setBusy("restore");
    try { await payApi("status", { orderId: id, p4: rP4 }); await pay.add({ id, p4: rP4 }); setRId(""); setRP4(""); }
    catch { setErr(t("주문을 찾지 못했습니다. 주문번호와 확인 숫자 4자리를 확인해 주세요.")); }
    setBusy("");
  }
  async function check() { setBusy("check"); await pay.refresh(); setBusy(""); }

  if (cfg && !cfg.available) return <p className="rp-banner warn" data-rp="pay-unavailable" id={id}>{t("이 환경에서는 결제 기능이 꺼져 있습니다(검수용 미리보기에서만 동작).")}</p>;
  return (
    <section className="rp-card rp-pay" id={id} data-rp="pay" data-pay-has={has ? "1" : "0"}>
      <h2 style={{ marginTop: 0 }}>{t("완성본 이용권")}</h2>
      {pending ? (
        <p className="rp-banner info" data-rp="pay-pending">{t("사범심사는 수사·재판 등 형사절차가 모두 끝난 뒤 진행됩니다. 지금은 질문 미리 보기와")} <b>{t("미리 준비 초안")}</b>{t("만 볼 수 있고, 결제·완성본은 처분이 나온 뒤에 할 수 있습니다.")}</p>
      ) : (
        <p className="rp-help" style={{ marginTop: 0 }}>{t("반성문·탄원서")} <b>{t("완성본(Word·PDF, 초안 표시 없음)")}</b>{t("과")} <b>{t("AI 작성본")}</b>{t(", 그리고 내 상황에 맞는 필요서류 목록은 부수를 먼저 정해 결제한 뒤 받을 수 있습니다. 결제 전에도 질문과 기본 서식 초안(‘초안 — 결제 후 완성본’ 표시)은 볼 수 있습니다.")}</p>
      )}
      {!pending && <BundleCard />}
      {!pending && <p data-rp="price"><b>{t("1부 {price}", { price: won(unit) })}</b>{t("(부가세 포함) — 반성문 1장 = 1부, 탄원서는 작성자 1명당 1부. 필요서류 목록과 확인용 번역본은 따로 값을 받지 않고 함께 드립니다. 결제는 계좌이체만 됩니다.")}</p>}
      {!pending && getLang() !== "ko" && <p className="rp-small" data-rp="price-lang-note">{t("가격과 장수는 한국어 제출본 기준입니다. 다른 언어로 쓰면 같은 내용의 확인용 번역본을 추가 요금 없이 함께 드립니다.")}</p>}

      {orders.filter((o) => o.status !== "cancelled").map((o) => <OrderCard key={o.orderId} o={o} cfg={cfg} onCheck={check} busy={busy === "check"} />)}

      {has && !pending && (
        <p className="rp-banner ok" data-rp="pass">
          {need === "stmt" ? t("반성문 이용권이 있습니다 — AI 작성본과 완성본 내려받기, 내 상황 필요서류 목록을 쓸 수 있습니다.") : t("탄원서 이용권 {total}부 중 {used}부 사용 · 남은 {left}부", { total: summary.petTotal, used: summary.petUsed, left: summary.petLeft })}
        </p>
      )}
      {!pending && (has || summary.waiting.length > 0) && !open && (
        <button type="button" className="rp-btn sub" onClick={() => { setOpen(true); setStmt(need === "stmt" && !summary.stmt ? 1 : 0); setPet(need === "pet" ? 1 : 0); }} data-rp="pay-more">{need === "pet" ? t("탄원서 부수 추가 구매") : t("부수 추가 구매")}</button>
      )}

      {showForm && (
        <div data-rp="pay-form">
          <h3>{t("몇 부 작성할지 고르기")}</h3>
          <label className="rp-opt"><input type="checkbox" data-rp="pay-stmt" checked={stmt === 1} onChange={(e) => setStmt(e.target.checked ? 1 : 0)} /><span>{t("본인 반성문 1부")}</span></label>
          <div className="rp-q" style={{ marginTop: 10 }}>
            <label htmlFor={`${id}-pet`}>{t("탄원서 부수(탄원서를 써 줄 사람 수)")}</label>
            <div className="rp-stepper">
              <button type="button" className="rp-btn sub" aria-label={t("탄원서 한 부 빼기")} onClick={() => setPet((n) => Math.max(0, n - 1))}>−</button>
              <input id={`${id}-pet`} data-rp="pay-pet" type="number" inputMode="numeric" min={0} max={cfg?.maxPet || 12} value={pet} onChange={(e) => setPet(Math.max(0, Math.min(cfg?.maxPet || 12, Number(e.target.value) || 0)))} />
              <button type="button" className="rp-btn sub" aria-label={t("탄원서 한 부 더하기")} onClick={() => setPet((n) => Math.min(cfg?.maxPet || 12, n + 1))}>+</button>
            </div>
            <p className="rp-help">{t("탄원 링크는 산 부수만큼만 만들 수 있습니다. 모자라면 나중에 추가로 살 수 있습니다.")}</p>
          </div>
          <p className="rp-total" data-rp="pay-total">{t("합계")} <b>{won(qty * unit)}</b> <span className="rp-small">{t("({price} × {n}부, 부가세 포함)", { price: won(unit), n: qty })}</span></p>
          <div className="rp-q"><label htmlFor={`${id}-phone`}>{t("전화번호(선택)")}</label><p className="rp-help">{t("비워 두어도 주문·입금 확인이 됩니다(입금자명 뒤 숫자 4자리로 확인). 적으면 다른 기기에서 주문을 불러올 때 전화번호 뒷4자리로 확인합니다.")}</p><input id={`${id}-phone`} data-rp="pay-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="010-1234-5678" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!phone && !phoneOk} />{phone && !phoneOk && <p className="rp-help" style={{ color: "#b00020" }}>{t("010-1234-5678 형식으로 적거나 비워 두세요.")}</p>}</div>
          <div className="rp-q"><label htmlFor={`${id}-name`}>{t("입금자명(필수)")}</label><p className="rp-help">{t("통장에 찍힐 이름입니다. 주문하면 이름 뒤에 붙일 숫자 4자리를 알려 드립니다.")}</p><input id={`${id}-name`} data-rp="pay-name" type="text" autoComplete="name" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} /></div>
          <PayNotices keepYears={cfg?.keepYears} pendingDays={cfg?.pendingDays} />
          <div className="rp-btns">
            <button type="button" className="rp-btn" onClick={order} disabled={!!busy || qty < 1} data-rp="pay-order">{busy === "order" ? t("주문하는 중…") : t("주문하고 입금 안내 받기({price})", { price: won(qty * unit) })}</button>
            {open && <button type="button" className="rp-btn sub" onClick={() => setOpen(false)}>{t("닫기")}</button>}
          </div>
        </div>
      )}
      {!showForm && !pending && <details style={{ marginTop: 10 }}><summary className="rp-small">{t("환불·개인정보·사업자 정보")}</summary><PayNotices keepYears={cfg?.keepYears} pendingDays={cfg?.pendingDays} /></details>}

      {!pending && (
        <details className="rp-restore" data-rp="pay-restore-box" style={{ marginTop: 10 }}>
          <summary className="rp-small">{t("다른 기기에서 결제했나요? 주문번호로 불러오기")}</summary>
          <div className="rp-two" style={{ marginTop: 8 }}>
            <div className="rp-q"><label htmlFor={`${id}-rid`}>{t("주문번호")}</label><input id={`${id}-rid`} data-rp="pay-rid" type="text" placeholder="RP-XXXX-XXXX" value={rId} onChange={(e) => setRId(e.target.value)} /></div>
            <div className="rp-q"><label htmlFor={`${id}-rp4`}>{t("확인 숫자 4자리")}</label><p className="rp-help" style={{ margin: "0 0 4px" }}>{t("전화번호 뒷4자리 — 전화번호를 적지 않았다면 입금자명 뒤 숫자 4자리")}</p><input id={`${id}-rp4`} data-rp="pay-rp4" type="text" inputMode="numeric" maxLength={4} value={rP4} onChange={(e) => setRP4(e.target.value.replace(/\D/g, ""))} /></div>
          </div>
          <button type="button" className="rp-btn sub" onClick={restore} disabled={!!busy} data-rp="pay-restore">{busy === "restore" ? t("불러오는 중…") : t("불러오기")}</button>
        </details>
      )}
      {err && <p className="rp-banner warn" role="alert" data-rp="pay-err">{err}</p>}
    </section>
  );
}
