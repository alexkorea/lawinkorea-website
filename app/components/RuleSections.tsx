/**
 * LAW-PAGES-1207 — 기준표 카드 렌더러(/visa-issuance-restrictions · /entry-ban-periods 공용).
 * 모든 섹션·항목을 언어와 무관하게 다 그린다. 항목마다 data-rule-item 을 달아
 * scripts/verify-restrictions.mjs 가 언어별 렌더 수를 센다.
 * 390px 에서 가로 넘침이 없도록 표 대신 카드(제목 줄 + 배지)로 그린다.
 */
import type { RLoc, RSection, RFaq } from "../lib/restrictions/types";
import { ACCENT } from "../lib/constants";

export const RA = {
  navy: ACCENT.navy,
  primary: ACCENT.primary,
  muted: "#475569",
  border: ACCENT.border,
  bg: "#f8f9fb",
};

const TONE: Record<string, { fg: string; bg: string }> = {
  high: { fg: "#7f1d1d", bg: "#fee2e2" },
  mid: { fg: "#7c2d12", bg: "#ffedd5" },
  low: { fg: "#1e3a5f", bg: "#e2e8f0" },
  info: { fg: "#0f4c5c", bg: "#e0f2f1" },
};

export function RuleSections({ sections, l, whenLabel }: { sections: RSection[]; l: RLoc; whenLabel?: string }) {
  return (
    <>
      {sections.map((s) => {
        const tone = TONE[s.tone ?? "low"];
        // 배지가 이름표(허가 종류)인 섹션은 '배지 위·글 아래'로 쌓는다(줄마다 들쭉날쭉 방지)
        const stack = s.layout === "stack";
        return (
          <section
            key={s.id}
            id={s.id}
            data-rule-section={s.id}
            style={{ background: "#fff", border: `1px solid ${RA.border}`, borderRadius: 10, padding: "18px 16px", marginBottom: 18, scrollMarginTop: 90 }}
          >
            <h3 style={{ fontSize: 17, fontWeight: 700, color: RA.navy, lineHeight: 1.4, margin: "0 0 8px", display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              {s.badge ? (
                <span style={{ fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 999, color: tone.fg, background: tone.bg }}>{s.badge[l]}</span>
              ) : null}
              <span>{s.title[l]}</span>
            </h3>
            {s.intro ? <p style={{ fontSize: 14, color: RA.muted, lineHeight: 1.7, margin: "0 0 10px" }}>{s.intro[l]}</p> : null}
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {s.items.map((it) => (
                <li
                  key={it.id}
                  id={it.id}
                  data-rule-item={it.id}
                  style={{ borderTop: `1px solid ${RA.border}`, padding: "12px 0", scrollMarginTop: 90 }}
                >
                  <div style={{ display: "flex", gap: stack ? 6 : 10, alignItems: "flex-start", flexDirection: stack ? "column" : "row" }}>
                    {/* 섹션 머리에 기간 배지가 있으면 줄마다 되풀이하지 않는다. 긴 이름표 배지는 글 위에 쌓는다 */}
                    {it.badge ? (
                      <span
                        style={{
                          flex: "0 0 auto",
                          maxWidth: stack ? "100%" : "42%",
                          fontSize: 12.5,
                          fontWeight: 700,
                          padding: "3px 9px",
                          borderRadius: 6,
                          color: tone.fg,
                          background: tone.bg,
                          lineHeight: 1.45,
                          overflowWrap: "anywhere",
                        }}
                      >
                        {it.badge[l]}
                      </span>
                    ) : null}
                    <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                      <p style={{ margin: 0, fontSize: 15, color: "#1f2937", lineHeight: 1.65, overflowWrap: "anywhere" }}>{it.text[l]}</p>
                      {it.when ? (
                        <p style={{ margin: "6px 0 0", fontSize: 13.5, color: RA.muted, lineHeight: 1.6 }}>
                          {whenLabel ? <strong style={{ color: RA.navy, fontWeight: 600 }}>{whenLabel} · </strong> : null}
                          {it.when[l]}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

export function RuleFaq({ faq, l, title }: { faq: RFaq[]; l: RLoc; title: string }) {
  return (
    <>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: RA.navy, margin: "32px 0 12px" }}>{title}</h2>
      {faq.map((f, i) => (
        <details key={i} style={{ background: "#fff", border: `1px solid ${RA.border}`, borderRadius: 8, padding: "12px 14px", marginBottom: 10 }}>
          <summary style={{ cursor: "pointer", fontSize: 15, fontWeight: 600, color: RA.navy, lineHeight: 1.5, minHeight: 28 }}>{f.q[l]}</summary>
          <p style={{ margin: "10px 0 0", fontSize: 14.5, color: "#1f2937", lineHeight: 1.75 }}>{f.a[l]}</p>
        </details>
      ))}
    </>
  );
}

export function faqJsonLd(faq: RFaq[], l: RLoc) {
  return {
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q[l], acceptedAnswer: { "@type": "Answer", text: f.a[l] } })),
  };
}

export function RuleCta({ base, title, body, button }: { base: string; title: string; body: string; button: string }) {
  return (
    <div style={{ marginTop: 36, background: RA.primary, borderRadius: 10, padding: "28px 22px", textAlign: "center" }}>
      <div style={{ color: "#fff", fontSize: 18, fontWeight: 700, marginBottom: 10 }}>{title}</div>
      <p style={{ color: "rgba(255,255,255,0.88)", fontSize: 14, lineHeight: 1.7, margin: "0 0 16px" }}>{body}</p>
      <a href={`${base}/contact`} style={{ display: "inline-block", background: "#fff", color: RA.primary, padding: "12px 28px", borderRadius: 6, fontSize: 15, fontWeight: 700, textDecoration: "none" }}>
        {button}
      </a>
    </div>
  );
}
