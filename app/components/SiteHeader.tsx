"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ACCENT, COMPANY } from "../lib/constants";
import { LANG_LABELS } from "../lib/content";
import { MEGA_HUB_READY, MEGA_ITEMS, MEGA_LABEL, type MegaGroupKey, type MegaLoc } from "../lib/nav-mega";
import { withCodeWrap } from "../lib/visa-code"; // CODEWRAP-1124

type NavKey = "home" | "review" | "fines" | "cases" | "process" | "blog";

const NAV_BY_LOCALE: Record<string, Record<NavKey, string>> = {
  ko: { home: "홈", review: "사범심사", fines: "벌금기준", cases: "확인 항목", process: "절차", blog: "블로그" },
  en: { home: "Home", review: "Offense Review", fines: "Fines", /* QA-1206-FIX 2: 1440 헤더 겹침 — "Fine Standards" 줄임 */ cases: "Checklist", process: "Process", blog: "Blog" },
  zh: { home: "首页", review: "事犯审查", fines: "罚款标准", cases: "确认事项", process: "流程", blog: "博客" },
  ja: { home: "ホーム", review: "事犯審査", fines: "罰金基準", cases: "確認項目", process: "手続き", blog: "ブログ" },
  vi: { home: "Trang chủ", review: "Xem xét vi phạm", fines: "Mức phạt", cases: "Cần kiểm tra", process: "Quy trình", blog: "Blog" },
};

const CTA_NAV: Record<string, string> = {
  ko: "긴급 상담",
  en: "Urgent Consult",
  zh: "紧急咨询",
  ja: "緊急相談",
  vi: "Tư vấn khẩn",
};

/** 사범심사 준비 도구 메뉴 이름(LAW-I18N-PROD-1202) — 푸터도 같은 값을 쓴다. */
export const PREP_LABEL: Record<string, string> = { ko: "사범심사 준비", en: "Review Prep", zh: "审查准备", ja: "審査準備", vi: "Chuẩn bị hồ sơ" };

/** LAW-PAGES-1207(보스 10266·10268) — '벌금기준' 옆 기준표 묶음. 벌금기준 링크는 그대로 두고 옆 화살표로 연다. */
const STANDARDS: Record<string, { more: string; items: { path: string; label: string }[] }> = {
  ko: { more: "기준표 더 보기", items: [{ path: "/fines", label: "벌금기준(범칙금·과태료)" }, { path: "/entry-ban-periods", label: "입국금지 기간 기준" }, { path: "/visa-issuance-restrictions", label: "사증발급 제한 기준" }] },
  en: { more: "More standards", items: [{ path: "/fines", label: "Fine standards" }, { path: "/entry-ban-periods", label: "Entry ban periods" }, { path: "/visa-issuance-restrictions", label: "Visa certificate restrictions" }] },
  zh: { more: "更多标准", items: [{ path: "/fines", label: "罚款标准" }, { path: "/entry-ban-periods", label: "禁止入境期间标准" }, { path: "/visa-issuance-restrictions", label: "签证发放限制标准" }] },
  ja: { more: "基準表をもっと見る", items: [{ path: "/fines", label: "罰金基準" }, { path: "/entry-ban-periods", label: "入国禁止期間の基準" }, { path: "/visa-issuance-restrictions", label: "査証発給制限基準" }] },
  vi: { more: "Thêm bảng tiêu chuẩn", items: [{ path: "/fines", label: "Mức phạt" }, { path: "/entry-ban-periods", label: "Thời hạn cấm nhập cảnh" }, { path: "/visa-issuance-restrictions", label: "Hạn chế cấp thị thực" }] },
};
const STD_PATHS = ["/fines", "/entry-ban-periods", "/visa-issuance-restrictions"];

const MENU_LABEL: Record<string, { open: string; close: string; lang: string }> = {
  ko: { open: "메뉴 열기", close: "메뉴 닫기", lang: "언어 선택" },
  en: { open: "Open menu", close: "Close menu", lang: "Select language" },
  zh: { open: "打开菜单", close: "关闭菜单", lang: "选择语言" },
  ja: { open: "メニューを開く", close: "メニューを閉じる", lang: "言語を選択" },
  vi: { open: "Mở menu", close: "Đóng menu", lang: "Chọn ngôn ngữ" },
};

const BRAND_BY_LOCALE: Record<string, string> = {
  ko: COMPANY.brandKo,
  en: "Vision · Law in Korea",
  zh: "飞展行政士事务所",
  ja: "ビジョン行政士事務所",
  vi: "Vision · Law in Korea",
};

function SiteHeader__Raw() {
  const pathname = usePathname();
  const router = useRouter();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState<MegaGroupKey | "standards" | null>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const megaRef = useRef<HTMLDivElement>(null);

  const localeMatch = pathname.match(/^\/(en|zh|ja|vi)(\/|$)/);
  const locale = localeMatch ? localeMatch[1] : "ko";
  const base = locale === "ko" ? "/ko" : `/${locale}`;
  const t = NAV_BY_LOCALE[locale] || NAV_BY_LOCALE.ko;
  const ctaNav = CTA_NAV[locale] || CTA_NAV.ko;
  const ml = MENU_LABEL[locale] || MENU_LABEL.ko;
  const brand = BRAND_BY_LOCALE[locale] || BRAND_BY_LOCALE.ko;

  const items: { key: NavKey; href: string; match: string }[] = [
    { key: "home", href: base, match: `^${base}/?$` },
    { key: "review", href: `${base}/immigration-offense-review`, match: "/immigration-offense-review" },
    { key: "fines", href: `${base}/fines`, match: "/fines" },
    { key: "cases", href: `${base}/cases`, match: "/cases" },
    { key: "process", href: `${base}/process`, match: "/process" },
    { key: "blog", href: `${base}/blog`, match: "/blog" },
  ];

  // LAW-PUB-1201(보스 msg 8788): '사범심사 준비'(도구) — '사범심사' 바로 옆. LAW-I18N-PROD-1202(보스 9047·9048): 5개 언어.
  const prep = PREP_LABEL[locale] ? { href: `/${locale}/review-prep`, match: "/review-prep", label: PREP_LABEL[locale] } : null;

  const isActive = (item: { key: NavKey; match: string }) =>
    item.key === "home"
      ? new RegExp(item.match).test(pathname)
      : item.key === "fines"
        ? STD_PATHS.some((p) => pathname.includes(p))
        : pathname.includes(item.match);
  const std = STANDARDS[locale] || STANDARDS.ko;

  // Close the drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
    setLangOpen(false);
    setMegaOpen(null);
  }, [pathname]);

  // Lock body scroll while the full-screen drawer is open.
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  // Esc closes drawer / language menu; outside click closes language menu.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        setLangOpen(false);
        setMegaOpen(null);
      }
    }
    function onClick(e: MouseEvent) {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) setMegaOpen(null);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  function changeLocale(newLocale: string) {
    const subpath = pathname.replace(/^\/(ko|en|zh|ja|vi)(?=\/|$)/, "") || "";
    router.push(`/${newLocale}${subpath}`);
    setLangOpen(false);
    setDrawerOpen(false);
  }

  const current = LANG_LABELS.find((l) => l.code === locale) ?? LANG_LABELS[0];
  const mloc = (["ko", "en", "ja", "zh", "vi"].includes(locale) ? locale : "ko") as MegaLoc;
  const megaGroups: MegaGroupKey[] = ["offenses", "dispositions"];
  const megaHref = (g: MegaGroupKey, slug: string) => `${base}/${g}/${slug}`;

  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <Link href={base} className="site-brand" aria-label={brand}>
            {/* 40px 로 그리는데 원본 PNG 는 200x200 16.4KB 였다. 2x WebP 로 0.8KB.
                JSON-LD 의 logo: 는 크롤러 호환 때문에 PNG 원본 그대로 둔다. */}
            <img src="/logo-sunshine-20260927-80.webp" alt="" width={40} height={40} aria-hidden="true" />
            <span className="site-brand-name">{brand}</span>
          </Link>

          <nav className="site-nav" aria-label="Primary" ref={megaRef}>
            {items.map((item) => (
              <span key={item.key} style={{ display: "contents" }}>
                {item.key === "fines" ? (
                  <div
                    className={`mega mega-std${megaOpen === "standards" ? " is-open" : ""}`}
                    onMouseEnter={() => setMegaOpen("standards")}
                    onMouseLeave={() => setMegaOpen((v) => (v === "standards" ? null : v))}
                  >
                    <Link
                      href={item.href}
                      className={`site-nav-link${isActive(item) ? " is-active" : ""}`}
                      aria-current={pathname.includes("/fines") ? "page" : undefined}
                    >
                      {t[item.key]}
                    </Link>
                    <button
                      type="button"
                      className="mega-caret"
                      aria-label={std.more}
                      aria-expanded={megaOpen === "standards"}
                      aria-controls="mega-standards"
                      onClick={() => setMegaOpen((v) => (v === "standards" ? null : "standards"))}
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </button>
                    <div id="mega-standards" className="mega-panel" hidden={megaOpen !== "standards"}>
                      <ul className="mega-list">
                        {std.items.map((it) => (
                          <li key={it.path}>
                            <Link href={`${base}${it.path}`} className="mega-link" data-nav={`std${it.path}`}>
                              {it.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : (
                <Link
                  href={item.href}
                  className={`site-nav-link${isActive(item) ? " is-active" : ""}`}
                  aria-current={isActive(item) ? "page" : undefined}
                >
                  {t[item.key]}
                </Link>
                )}
                {item.key === "review" && prep && (
                  <Link
                    href={prep.href}
                    className={`site-nav-link${pathname.includes(prep.match) ? " is-active" : ""}`}
                    aria-current={pathname.includes(prep.match) ? "page" : undefined}
                    data-nav="review-prep"
                  >
                    {prep.label}
                  </Link>
                )}
                {/* QA1103-FIX 5(맥7 2026-11-04) — '사건 유형'·'받은 처분' 드롭다운. 마우스 올림·클릭·키보드(Enter/Space·Esc) 모두 연다 */}
                {item.key === "review" &&
                  megaGroups.map((g) => (
                    <div
                      key={g}
                      className={`mega${megaOpen === g ? " is-open" : ""}`}
                      onMouseEnter={() => setMegaOpen(g)}
                      onMouseLeave={() => setMegaOpen((v) => (v === g ? null : v))}
                    >
                      <button
                        type="button"
                        className={`site-nav-link mega-trigger${pathname.includes(`/${g}`) ? " is-active" : ""}`}
                        aria-expanded={megaOpen === g}
                        aria-controls={`mega-${g}`}
                        onClick={() => setMegaOpen((v) => (v === g ? null : g))}
                      >
                        {MEGA_LABEL[mloc][g]}
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                      </button>
                      <div id={`mega-${g}`} className="mega-panel" hidden={megaOpen !== g}>
                        <ul className={`mega-list${MEGA_ITEMS[g].length > 5 ? " is-cols" : ""}`}>
                          {MEGA_ITEMS[g].map((it) => (
                            <li key={it.slug}>
                              <Link href={megaHref(g, it.slug)} className="mega-link">
                                {it.t[mloc]}
                              </Link>
                            </li>
                          ))}
                        </ul>
                        {MEGA_HUB_READY[g].includes(mloc) && (
                          <Link href={`${base}/${g}`} className="mega-all">
                            {MEGA_LABEL[mloc].all} →
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
              </span>
            ))}
          </nav>

          <div className="site-header-actions">
            <div className="lang-switch" ref={langRef}>
              <button
                type="button"
                className="lang-trigger"
                aria-haspopup="listbox"
                aria-expanded={langOpen}
                aria-label={ml.lang}
                onClick={() => setLangOpen((v) => !v)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3 12h18M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18" />
                </svg>
                <span>{current.short}</span>
              </button>
              {langOpen && (
                <ul className="lang-menu" role="listbox" aria-label={ml.lang}>
                  {LANG_LABELS.map(({ code, label }) => (
                    <li key={code}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={code === locale}
                        className={`lang-option${code === locale ? " is-active" : ""}`}
                        onClick={() => changeLocale(code)}
                      >
                        {label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <Link href={`${base}/urgent-consultation`} className="header-cta">
              <span className="header-cta-dot" aria-hidden="true" />
              <span className="header-cta-text">{ctaNav}</span>
            </Link>

            <button
              type="button"
              className="drawer-toggle"
              aria-label={drawerOpen ? ml.close : ml.open}
              aria-expanded={drawerOpen}
              aria-controls="site-drawer"
              onClick={() => setDrawerOpen((v) => !v)}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                {drawerOpen ? (
                  <>
                    <path d="M6 6l12 12" />
                    <path d="M18 6L6 18" />
                  </>
                ) : (
                  <>
                    <path d="M4 7h16" />
                    <path d="M4 12h16" />
                    <path d="M4 17h16" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>
      </header>

      <div id="site-drawer" className={`site-drawer${drawerOpen ? " is-open" : ""}`} hidden={!drawerOpen}>
        <nav className="drawer-nav" aria-label="Primary mobile">
          {items.map((item) => (
            <span key={item.key} style={{ display: "contents" }}>
              <Link
                href={item.href}
                className={`drawer-link${isActive(item) ? " is-active" : ""}`}
                aria-current={isActive(item) ? "page" : undefined}
              >
                {t[item.key]}
              </Link>
              {item.key === "fines" &&
                std.items
                  .filter((it) => it.path !== "/fines")
                  .map((it) => (
                    <Link key={it.path} href={`${base}${it.path}`} className="drawer-sublink drawer-std" data-nav={`std${it.path}`}>
                      {it.label}
                    </Link>
                  ))}
              {item.key === "review" && prep && (
                <Link
                  href={prep.href}
                  className={`drawer-link${pathname.includes(prep.match) ? " is-active" : ""}`}
                  aria-current={pathname.includes(prep.match) ? "page" : undefined}
                  data-nav="review-prep"
                >
                  {prep.label}
                </Link>
              )}
              {item.key === "review" &&
                megaGroups.map((g) => (
                  <details key={g} className="drawer-group">
                    <summary className="drawer-link">{MEGA_LABEL[mloc][g]}</summary>
                    <ul>
                      {MEGA_ITEMS[g].map((it) => (
                        <li key={it.slug}>
                          <Link href={megaHref(g, it.slug)} className="drawer-sublink">
                            {it.t[mloc]}
                          </Link>
                        </li>
                      ))}
                      {MEGA_HUB_READY[g].includes(mloc) && (
                        <li>
                          <Link href={`${base}/${g}`} className="drawer-sublink">
                            {MEGA_LABEL[mloc].all} →
                          </Link>
                        </li>
                      )}
                    </ul>
                  </details>
                ))}
            </span>
          ))}
        </nav>

        <div className="drawer-langs" role="group" aria-label={ml.lang}>
          {LANG_LABELS.map(({ code, label }) => (
            <button
              key={code}
              type="button"
              className={`drawer-lang${code === locale ? " is-active" : ""}`}
              onClick={() => changeLocale(code)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="drawer-footer">
          <Link href={`${base}/urgent-consultation`} className="drawer-cta">
            {ctaNav}
          </Link>
          <a href={`tel:${COMPANY.phone}`} className="drawer-tel">
            {COMPANY.phone}
          </a>
        </div>
      </div>
    </>
  );
}

// CODEWRAP-1124: 체류자격 코드 nowrap 스팬(app/lib/visa-code.tsx)
export default withCodeWrap(SiteHeader__Raw);
