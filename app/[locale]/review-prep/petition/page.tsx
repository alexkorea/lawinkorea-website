// LAW-SABEOM-1201 사범심사 준비 도구 — 1차 한국어만(보스 msg 8662).
// LAW-PUB-1201(보스 msg 8788): 공개 — index·사이트맵 포함, canonical 은 자기 주소, hreflang 은 ko 만(다국어는 LAW-I18N 후).
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { alternatesFor, brandTitle, ogFor } from "../../../lib/seo";
import { PetitionLazy as App } from "../../../components/review-prep/Lazy";

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ locale: "ko" }];
}
export const metadata: Metadata = {
  title: brandTitle("사범심사 탄원서 요청"),
  description: "부모·배우자·직장동료·고용주·친구 등 작성자별 링크를 만들어 탄원서를 부탁하고, 작성자가 확인한 문서를 내려받습니다.",
  alternates: alternatesFor("ko", "/review-prep/petition", ["ko"]),
  openGraph: ogFor("ko", "/review-prep/petition", { title: "사범심사 탄원서 요청 · Law in Korea", description: "부모·배우자·직장동료·고용주·친구 등 작성자별 링크를 만들어 탄원서를 부탁하고, 작성자가 확인한 문서를 내려받습니다." }),
};

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "ko") notFound();
  return <App />;
}
