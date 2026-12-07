import { notFound } from "next/navigation";
import { PageHero } from "../../components/DetailHero"; // ALLIMG-1207
import type { Metadata } from "next";
import { alternatesFor, hreflangOf, OG_LOCALE, ogFor } from "../../lib/seo";
import { SITE } from "../../lib/constants";
import { R_LOCALES, rLocale, countItems } from "../../lib/restrictions/types";
import { VL_SECTIONS, VL_FAQ, VL_UI, VL_SLUG } from "../../lib/restrictions/visa-limit";
import { RuleSections, RuleFaq, RuleCta, faqJsonLd, RA } from "../../components/RuleSections";
import { codeWrapPage } from "../../lib/visa-code";

/**
 * LAW-PAGES-1207 (보스 10266·10268) — 사증발급인정서 발급 제한 기준.
 * 데이터 원천: app/lib/restrictions/visa-limit.ts (현행 시행규칙 기준, 원본 문서 대조는 파일 머리말).
 */

export async function generateStaticParams() {
  return R_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!(R_LOCALES as readonly string[]).includes(locale)) return {};
  const l = rLocale(locale);
  const title = VL_UI.title[l];
  const description = VL_UI.description[l];
  const ogImage = `${SITE.url}/og/visa-issuance-restrictions-${l}.png`;
  return {
    title: { absolute: title },
    description,
    alternates: alternatesFor(l, VL_SLUG),
    openGraph: {
      ...ogFor(l, VL_SLUG),
      type: "website",
      title,
      description,
      url: `${SITE.url}/${l}${VL_SLUG}`,
      locale: OG_LOCALE[l],
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [ogImage] },
  };
}

async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!(R_LOCALES as readonly string[]).includes(locale)) notFound();
  const l = rLocale(locale);
  const u = (k: string) => VL_UI[k][l];
  const base = `/${l}`;
  const url = `${SITE.url}/${l}${VL_SLUG}`;
  // 기준 수 = '허가 종류' 섹션을 뺀 항목 수
  const n = countItems(VL_SECTIONS.filter((s) => s.id !== "permits"));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: u("title"),
        description: u("description"),
        inLanguage: hreflangOf(l),
        isPartOf: { "@type": "WebSite", url: SITE.url, name: "Law in Korea" },
        primaryImageOfPage: `${SITE.url}/og/visa-issuance-restrictions-${l}.png`,
        breadcrumb: { "@id": `${url}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: u("home"), item: `${SITE.url}${base}` },
          { "@type": "ListItem", position: 2, name: u("crumb"), item: url },
        ],
      },
      { ...faqJsonLd(VL_FAQ, l), "@id": `${url}#faq` },
    ],
  };

  const permits = VL_SECTIONS.filter((s) => s.id === "permits");
  const rules = VL_SECTIONS.filter((s) => s.id !== "permits");
  const link = { color: RA.primary, textDecoration: "none" } as const;

  return (
    <main lang={hreflangOf(l)} style={{ background: RA.bg, minHeight: "100vh", wordBreak: l === "ko" ? "keep-all" : "normal" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "28px 16px 80px" }}>
        <nav aria-label="breadcrumb" style={{ fontSize: 13, color: RA.muted, marginBottom: 14 }}>
          <a href={base} style={{ ...link, display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 44, minWidth: 24 }}>{u("home")}</a>
          <span style={{ margin: "0 8px" }}>›</span>
          <span>{u("crumb")}</span>
        </nav>

        <PageHero page="visa-issuance-restrictions" locale={l} />
        <h1 style={{ fontSize: "clamp(22px, 3.2vw, 34px)", fontWeight: 700, color: RA.navy, lineHeight: 1.3, margin: "0 0 10px" }}>{u("h1")}</h1>
        <div style={{ fontSize: 13, fontWeight: 600, color: RA.primary, marginBottom: 14 }}>{u("summary").replace("{n}", String(n))}</div>
        <p style={{ fontSize: 16, color: RA.muted, lineHeight: 1.75, margin: "0 0 20px" }}>{u("lead")}</p>

        <div style={{ background: "#fff", border: `1px solid ${RA.border}`, borderRadius: 10, padding: "14px 16px", marginBottom: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: RA.navy, marginBottom: 6 }}>{u("quickTitle")}</div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, color: "#1f2937", lineHeight: 1.8 }}>
            {u("quick").split(" | ").map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>

        <div style={{ background: "#fffbeb", border: "1px solid #f59e0b", borderRadius: 10, padding: "12px 16px", marginBottom: 26, fontSize: 13.5, color: "#78350f", lineHeight: 1.7 }}>
          {u("shortNote")}
        </div>

        <RuleSections sections={permits} l={l} />
        <RuleSections sections={rules} l={l} whenLabel={u("whenLabel")} />

        <RuleFaq faq={VL_FAQ} l={l} title={u("faqTitle")} />

        <RuleCta base={base} title={u("ctaTitle")} body={u("ctaBody")} button={u("ctaButton")} />

        <h2 style={{ fontSize: 16, fontWeight: 700, color: RA.navy, margin: "32px 0 10px" }}>{u("relatedTitle")}</h2>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 2.2 }}>
          <li><a href={`${base}/entry-ban-periods`} style={link}>{u("relEntryBan")}</a></li>
          <li><a href={`${base}/fines`} style={link}>{u("relFines")}</a></li>
          <li><a href={`${base}/blog/false-invitation-visa-application-penalty`} style={link}>{u("relFalseInv")}</a></li>
          <li><a href={`${base}/blog/illegal-employer-penalty`} style={link}>{u("relEmployer")}</a></li>
          <li><a href={`${base}/dispositions/visa-denial`} style={link}>{u("relVisaDenial")}</a></li>
        </ul>

        <p style={{ marginTop: 26, background: "#fff", border: `1px solid ${RA.border}`, borderRadius: 8, padding: "14px 16px", fontSize: 12.5, color: RA.muted, lineHeight: 1.7 }}>
          {u("disclaimer")}
        </p>
      </div>
    </main>
  );
}

export default codeWrapPage(Page);
