// LAW-I18N-1201(보스 8758): ko·en·zh·ja·vi 5개 언어(다국어 쪽은 noindex — meta.ts).
// LAW-SABEOM-1201 사범심사 준비 도구 — 1차 한국어만(보스 msg 8662). 프리뷰 검수 전까지 noindex·사이트맵 제외.
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { rpMetadata, rpParams, isRpLocale } from "../meta";
import { WriteLazy as App } from "../../../components/review-prep/Lazy";

export const dynamicParams = false;
export function generateStaticParams() {
  return rpParams();
}
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return rpMetadata("write", (await params).locale);
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isRpLocale(locale)) notFound();
  return <App lang={locale} />;
}
