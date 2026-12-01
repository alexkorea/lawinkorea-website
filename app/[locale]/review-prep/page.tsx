// LAW-SABEOM-1201 사범심사 준비 도구 — 1차 한국어만(보스 msg 8662).
// LAW-PUB-1201(보스 msg 8788): 공개 — index·사이트맵 포함, canonical 은 자기 주소, hreflang 은 ko 만(다국어는 LAW-I18N 후).
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { alternatesFor, brandTitle, ogFor } from "../../lib/seo";
import { PrepLazy as App } from "../../components/review-prep/Lazy";

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ locale: "ko" }];
}
export const metadata: Metadata = {
  title: brandTitle("사범심사 준비 도구 — 필요서류 확인"),
  description: "출입국 사범심사를 앞두고 내 상황과 사건 유형에 맞춰 준비할 서류를 정리하고, 반성문과 탄원서를 한국어 문서로 만드는 도구입니다.",
  alternates: alternatesFor("ko", "/review-prep", ["ko"]),
  openGraph: ogFor("ko", "/review-prep", { title: "사범심사 준비 도구 — 필요서류 확인 · Law in Korea", description: "출입국 사범심사를 앞두고 내 상황과 사건 유형에 맞춰 준비할 서류를 정리하고, 반성문과 탄원서를 한국어 문서로 만드는 도구입니다." }),
};

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "ko") notFound();
  return <App />;
}
