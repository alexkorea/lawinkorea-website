"use client";
// LAW-PAY-1201 — 사범심사 도구 화면은 브라우저에서만 그린다(noindex 도구, 서버 렌더 불필요).
// 서버 번들(Pages Functions 25MiB 한도)에서 도구 코드·규칙 JSON 을 빼기 위해 ssr:false 로 불러온다.
import dynamic from "next/dynamic";

const loading = () => <div className="rp" data-ready="0" style={{ maxWidth: 860, margin: "0 auto", padding: "24px 16px" }}><p>불러오는 중…</p></div>;
export const PrepLazy = dynamic(() => import("./PrepApp"), { ssr: false, loading });
export const StatementLazy = dynamic(() => import("./StatementApp"), { ssr: false, loading });
export const PetitionLazy = dynamic(() => import("./PetitionApp"), { ssr: false, loading });
export const WriteLazy = dynamic(() => import("./WriteApp"), { ssr: false, loading });
export const AdminLazy = dynamic(() => import("./AdminApp"), { ssr: false, loading });
