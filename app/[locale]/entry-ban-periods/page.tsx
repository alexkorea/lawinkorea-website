import { notFound } from "next/navigation";
import { PageHero } from "../../components/DetailHero"; // ALLIMG-1207
import type { Metadata } from "next";
import { alternatesFor, hreflangOf, OG_LOCALE, ogFor } from "../../lib/seo";
import { SITE } from "../../lib/constants";
import { R_LOCALES, rLocale, countItems } from "../../lib/restrictions/types";
import { EB_SECTIONS, EB_FAQ, EB_UI, EB_SLUG, EB_QUICK } from "../../lib/restrictions/entry-ban";
import { RuleSections, RuleFaq, RuleCta, faqJsonLd, RA } from "../../components/RuleSections";
import { codeWrapPage } from "../../lib/visa-code";

/**
 * LAW-PAGES-1207 (보스 10266·10268) — 입국금지 기간 기준.
 * 데이터 원천: app/lib/restrictions/entry-ban.ts. 법률로 확인되는 부분(사유 8가지·강제퇴거 후 5년)과
 * 실무 기준(나머지 기간)을 섹션으로 나누어, 실무 기준 앞에는 '달라질 수 있음' 안내를 붙인다.
 */

export async function generateStaticParams() {
  return R_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!(R_LOCALES as readonly string[]).includes(locale)) return {};
  const l = rLocale(locale);
  const title = EB_UI.title[l];
  const description = EB_UI.description[l];
  const ogImage = `${SITE.url}/og/entry-ban-periods-${l}.png`;
  return {
    title: { absolute: title },
    description,
    alternates: alternatesFor(l, EB_SLUG),
    openGraph: {
      ...ogFor(l, EB_SLUG),
      type: "website",
      title,
      description,
      url: `${SITE.url}/${l}${EB_SLUG}`,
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
  const u = (k: string) => EB_UI[k][l];
  const base = `/${l}`;
  const url = `${SITE.url}/${l}${EB_SLUG}`;
  const n = countItems(EB_SECTIONS);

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
        primaryImageOfPage: `${SITE.url}/og/entry-ban-periods-${l}.png`,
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
      { ...faqJsonLd(EB_FAQ, l), "@id": `${url}#faq` },
    ],
  };

  const legal = EB_SECTIONS.filter((s) => s.id === "legal-grounds");
  const practice = EB_SECTIONS.filter((s) => s.id !== "legal-grounds");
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

        <PageHero page="entry-ban-periods" locale={l} />
        <h1 style={{ fontSize: "clamp(22px, 3.2vw, 34px)", fontWeight: 700, color: RA.navy, lineHeight: 1.3, margin: "0 0 10px" }}>{u("h1")}</h1>
        <div style={{ fontSize: 13, fontWeight: 600, color: RA.primary, marginBottom: 14 }}>{u("summary").replace("{n}", String(n))}</div>
        <p style={{ fontSize: 16, color: RA.muted, lineHeight: 1.75, margin: "0 0 22px" }}>{u("lead")}</p>

        {/* 빠른 찾기 — 상황별 카드. 줄을 누르면 해당 기준 항목으로 이동 */}
        <h2 style={{ fontSize: 18, fontWeight: 700, color: RA.navy, margin: "0 0 6px" }}>{u("quickTitle")}</h2>
        <p style={{ fontSize: 13, color: RA.muted, margin: "0 0 12px" }}>{u("quickHint")}</p>
        <div className="eb-quick" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: 12, marginBottom: 28 }}>
          {EB_QUICK.map((g) => (
            <section key={g.id} data-quick={g.id} style={{ background: "#fff", border: `1px solid ${RA.border}`, borderRadius: 10, padding: "12px 12px 6px" }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: RA.navy, margin: "0 0 6px" }}>{g.title[l]}</h3>
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {g.rows.map((r, i) => (
                  <li key={i} style={{ borderTop: i ? `1px solid ${RA.border}` : "none" }}>
                    <a
                      href={`#${r.to}`}
                      style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, minHeight: 44, padding: "6px 2px", textDecoration: "none", color: "#1f2937", fontSize: 14, lineHeight: 1.45 }}
                    >
                      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{r.cond[l]}</span>
                      <strong style={{ flex: "0 0 auto", maxWidth: "45%", textAlign: "right", color: RA.primary, fontSize: 14 }}>{r.period[l]}</strong>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <RuleSections sections={legal} l={l} />

        <h2 style={{ fontSize: 18, fontWeight: 700, color: RA.navy, margin: "30px 0 10px" }}>{u("practiceTitle")}</h2>
        <div style={{ background: "#fffbeb", border: "1px solid #f59e0b", borderRadius: 10, padding: "12px 16px", marginBottom: 16, fontSize: 13.5, color: "#78350f", lineHeight: 1.7 }}>
          {u("practiceNote")}
        </div>
        <RuleSections sections={practice} l={l} />

        <div style={{ background: "#fff", border: `1px solid ${RA.border}`, borderLeft: `4px solid ${RA.primary}`, borderRadius: 10, padding: "16px 16px", margin: "10px 0 0" }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: RA.navy, marginBottom: 6 }}>{u("removalTitle")}</div>
          <p style={{ fontSize: 14, color: "#1f2937", lineHeight: 1.7, margin: "0 0 8px" }}>{u("removalBody")}</p>
          <a href={`${base}/blog/entry-ban-removal`} style={{ ...link, fontWeight: 700, display: "inline-flex", alignItems: "center", minHeight: 44 }}>{u("removalLink")} →</a>
        </div>

        <RuleFaq faq={EB_FAQ} l={l} title={u("faqTitle")} />

        <RuleCta base={base} title={u("ctaTitle")} body={u("ctaBody")} button={u("ctaButton")} />

        <h2 style={{ fontSize: 16, fontWeight: 700, color: RA.navy, margin: "32px 0 10px" }}>{u("relatedTitle")}</h2>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 2.2 }}>
          <li><a href={`${base}/blog/entry-ban-removal`} style={link}>{u("relRemoval")}</a></li>
          <li><a href={`${base}/visa-issuance-restrictions`} style={link}>{u("relVisaLimit")}</a></li>
          <li><a href={`${base}/fines`} style={link}>{u("relFines")}</a></li>
          <li><a href={`${base}/dispositions/entry-ban`} style={link}>{u("relEntryBan")}</a></li>
          <li><a href={`${base}/dispositions/deportation-order`} style={link}>{u("relDeport")}</a></li>
          <li><a href={`${base}/blog/drug-case-deportation`} style={link}>{u("relDrug")}</a></li>
        </ul>

        <p style={{ marginTop: 26, background: "#fff", border: `1px solid ${RA.border}`, borderRadius: 8, padding: "14px 16px", fontSize: 12.5, color: RA.muted, lineHeight: 1.7 }}>
          {u("disclaimer")}
        </p>
      </div>
    </main>
  );
}

export default codeWrapPage(Page);
