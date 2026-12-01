// LAW-SABEOM-1201 사범심사 준비 도구 — 1차 한국어만(보스 msg 8662). 프리뷰 검수 전까지 noindex·사이트맵 제외.
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { brandTitle } from "../../../lib/seo";
import { AdminLazy as App } from "../../../components/review-prep/Lazy";

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ locale: "ko" }];
}
export const metadata: Metadata = {
  title: brandTitle("사범심사 도구 — 주문 관리"),
  description: "사범심사 준비 도구 주문 관리(사무소 전용).",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "ko") notFound();
  return <App />;
}
