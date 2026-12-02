"use client";
// LAW-PAY-1201 — 사범심사 도구 화면은 브라우저에서만 그린다(noindex 도구, 서버 렌더 불필요).
// 서버 번들(Pages Functions 25MiB 한도)에서 도구 코드·규칙 JSON 을 빼기 위해 ssr:false 로 불러온다.
// LAW-I18N-1201: 화면 언어 사전은 브라우저 전용 입구(XEntry → LangEntry)에서 먼저 불러와 바꿔 끼운다
//  (이 파일에서 i18n.ts 를 import 하거나 dynamic 로더를 감싸면 4개 언어 사전이 서버 번들로 들어가 25MiB 를 넘는다 — 2026-12-01 실측 8000101).
import dynamic from "next/dynamic";
import type { ComponentType } from "react";

const LOADING: Record<string, string> = { ko: "불러오는 중…", en: "Loading…", zh: "正在加载…", ja: "読み込み中…", vi: "Đang tải…" };
let ssrLang = "ko";
const pageLang = () => (typeof location !== "undefined" ? location.pathname.split("/")[1] : ssrLang) || "ko";
const loading = () => { const l = pageLang(); return <div className="rp" data-ready="0" style={{ maxWidth: 860, margin: "0 auto", padding: "24px 16px" }}><p>{LOADING[l] || LOADING.ko}</p></div>; };

function gate(C: ComponentType) {
  return function LangGate({ lang }: { lang?: string }) { ssrLang = lang || "ko"; return <C />; };
}
export const PrepLazy = gate(dynamic(() => import("./PrepEntry"), { ssr: false, loading }));
export const StatementLazy = gate(dynamic(() => import("./StatementEntry"), { ssr: false, loading }));
export const PetitionLazy = gate(dynamic(() => import("./PetitionEntry"), { ssr: false, loading }));
export const WriteLazy = gate(dynamic(() => import("./WriteEntry"), { ssr: false, loading }));
export const AdminLazy = dynamic(() => import("./AdminApp"), { ssr: false, loading });
