// LAW-SABEOM-1201 사범심사 준비 도구 — 1차 한국어만(보스 msg 8662). 프리뷰 검수 전까지 noindex·사이트맵 제외.
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { brandTitle } from "../../../lib/seo";
import { StatementLazy as App } from "../../../components/review-prep/Lazy";

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ locale: "ko" }];
}
export const metadata: Metadata = {
  title: brandTitle("사범심사 반성문 쓰기"),
  description: "필요서류 확인에서 입력한 사실을 가져와 확인·수정한 뒤 한국어 반성문을 Word·PDF 로 내려받습니다.",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "ko") notFound();
  return <App />;
}
