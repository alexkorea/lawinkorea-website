"use client";
// LAW-PAY-1201 — 사범심사 도구 화면은 브라우저에서만 그린다(noindex 도구, 서버 렌더 불필요).
// 서버 번들(Pages Functions 25MiB 한도)에서 도구 코드·규칙 JSON 을 빼기 위해 ssr:false 로 불러온다.
// LAW-I18N-1201: 화면 언어 사전(review-prep-i18n.<언어>.generated.json)을 앱보다 먼저 불러와 바꿔 끼운다.
import dynamic from "next/dynamic";
import { useEffect, useState, type ComponentType } from "react";
import { loadLang, isLang, type Lang } from "../../lib/review-prep/i18n";

const LOADING: Record<string, string> = { ko: "불러오는 중…", en: "Loading…", zh: "正在加载…", ja: "読み込み中…", vi: "Đang tải…" };
const box = (l = "ko") => <div className="rp" data-ready="0" style={{ maxWidth: 860, margin: "0 auto", padding: "24px 16px" }}><p>{LOADING[l] || LOADING.ko}</p></div>;
const loading = () => box(typeof document !== "undefined" ? document.documentElement.lang.slice(0, 2) : "ko");

function gate(C: ComponentType) {
  return function LangGate({ lang }: { lang?: string }) {
    const l: Lang = isLang(lang) ? lang : "ko";
    const [ready, setReady] = useState<Lang | null>(null);
    useEffect(() => {
      let on = true;
      loadLang(l).then(() => { if (on) setReady(l); }, () => { if (on) setReady(l); });
      return () => { on = false; };
    }, [l]);
    return ready === l ? <C /> : box(l);
  };
}
export const PrepLazy = gate(dynamic(() => import("./PrepApp"), { ssr: false, loading }));
export const StatementLazy = gate(dynamic(() => import("./StatementApp"), { ssr: false, loading }));
export const PetitionLazy = gate(dynamic(() => import("./PetitionApp"), { ssr: false, loading }));
export const WriteLazy = gate(dynamic(() => import("./WriteApp"), { ssr: false, loading }));
export const AdminLazy = dynamic(() => import("./AdminApp"), { ssr: false, loading });
