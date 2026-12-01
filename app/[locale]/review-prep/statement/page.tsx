// LAW-SABEOM-1201 사범심사 준비 도구 — 1차 한국어만(보스 msg 8662).
// LAW-PUB-1201(보스 msg 8788): 공개 — index·사이트맵 포함, canonical 은 자기 주소, hreflang 은 ko 만(다국어는 LAW-I18N 후).
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { alternatesFor, brandTitle, ogFor } from "../../../lib/seo";
import { StatementLazy as App } from "../../../components/review-prep/Lazy";

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ locale: "ko" }];
}
export const metadata: Metadata = {
  title: brandTitle("사범심사 반성문 쓰기"),
  description: "필요서류 확인에서 입력한 사실을 가져와 확인·수정한 뒤 한국어 반성문을 Word·PDF 로 내려받습니다.",
  alternates: alternatesFor("ko", "/review-prep/statement", ["ko"]),
  openGraph: ogFor("ko", "/review-prep/statement", { title: "사범심사 반성문 쓰기 · Law in Korea", description: "필요서류 확인에서 입력한 사실을 가져와 확인·수정한 뒤 한국어 반성문을 Word·PDF 로 내려받습니다." }),
};

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "ko") notFound();
  return <App />;
}
