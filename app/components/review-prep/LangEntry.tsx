"use client";
// LAW-I18N-1201 — 브라우저 전용 입구: 화면 언어 사전을 먼저 불러온 뒤 앱을 그린다.
// Lazy.tsx 는 dynamic(() => import("./XEntry"), { ssr:false }) 꼴만 써야 서버 번들에서 빠진다(25MiB 한도).
import { useEffect, useState, type ComponentType } from "react";
import { loadLang, isLang, getLang } from "../../lib/review-prep/i18n";

const LOADING: Record<string, string> = { ko: "불러오는 중…", en: "Loading…", zh: "正在加载…", ja: "読み込み中…", vi: "Đang tải…" };
export function withLangEntry(App: ComponentType) {
  return function LangEntry() {
    const l0 = location.pathname.split("/")[1];
    const l = isLang(l0) ? l0 : "ko";
    const [ready, setReady] = useState(getLang() === l && l === "ko");
    useEffect(() => { let on = true; loadLang(l).catch(() => {}).finally(() => { if (on) setReady(true); }); return () => { on = false; }; }, [l]);
    return ready ? <App /> : <div className="rp" data-ready="0" style={{ maxWidth: 860, margin: "0 auto", padding: "24px 16px" }}><p>{LOADING[l]}</p></div>;
  };
}
