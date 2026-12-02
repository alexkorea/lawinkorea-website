"use client";
// LAW-I18N-1201 — 브라우저 전용 입구: 화면 언어 사전을 먼저 불러온 뒤 앱을 그린다.
// Lazy.tsx 는 dynamic(() => import("./XEntry"), { ssr:false }) 꼴만 써야 서버 번들에서 빠진다(25MiB 한도).
// LAW-I18N-PROD-1202: 헤더 언어 전환(클라이언트 이동 /ko/review-prep → /en/review-prep)에서 앱이 다시 그려지지 않아
//  화면이 한국어로 남던 문제 — 언어는 usePathname() 으로 읽고(렌더 중 location 은 옛 주소일 수 있음),
//  사전을 불러온 뒤 key={언어} 로 앱을 새로 올린다(첫 로드와 같은 상태).
import { useEffect, useState, type ComponentType } from "react";
import { usePathname } from "next/navigation";
import { loadLang, isLang, getLang, type Lang } from "../../lib/review-prep/i18n";

const LOADING: Record<string, string> = { ko: "불러오는 중…", en: "Loading…", zh: "正在加载…", ja: "読み込み中…", vi: "Đang tải…" };
export function withLangEntry(App: ComponentType) {
  return function LangEntry() {
    const l0 = (usePathname() || "").split("/")[1];
    const l: Lang = isLang(l0) ? l0 : "ko";
    const [readyFor, setReadyFor] = useState<Lang | "">(getLang() === l && l === "ko" ? l : "");
    useEffect(() => { let on = true; loadLang(l).catch(() => {}).finally(() => { if (on) setReadyFor(l); }); return () => { on = false; }; }, [l]);
    return readyFor === l ? <App key={l} /> : <div className="rp" data-ready="0" style={{ maxWidth: 860, margin: "0 auto", padding: "24px 16px" }}><p>{LOADING[l]}</p></div>;
  };
}
