"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ACCENT, COMPANY, officeName, repName, officeKoLine } from "../lib/constants";
import { CATALOG_LINK_LABEL } from "../lib/reco/catalog";
import { withCodeWrap } from "../lib/visa-code"; // CODEWRAP-1124
import { PREP_LABEL } from "./SiteHeader"; // LAW-I18N-PROD-1202

const NAV: Record<string, {
  about: string; cases: string; process: string; blog: string; offenses: string; dispositions: string; contact: string;
  address: string; addressDetail: string; tel: string; hours: string; hoursVal: string;
  copy: string;
  bizName: string; bizRep: string; bizNo: string;
  menuTitle?: string; servicesTitle?: string; privacy?: string; terms?: string;
}> = {
  ko: {
    about: "소개", cases: "확인 항목", process: "절차", blog: "블로그", offenses: "위반 유형", dispositions: "처분 유형", contact: "상담 문의",
    address: "서울특별시 중구 퇴계로 324, 3층(광희동2가, 성우빌딩)",
    addressDetail: "(우) 04614",
    tel: "대표전화",
    hours: "운영시간",
    hoursVal: "평일 09:30 – 17:30",
    copy: "Law in Korea. All rights reserved.",
    bizName: "상호", bizRep: "대표", bizNo: "사업자등록번호",
    // QA1014-FIX L2(맥7 2026-10-15) — 한국어 푸터 영문 제목·링크를 한국어로. 다른 언어는 기본값(영문) 유지
    menuTitle: "메뉴", servicesTitle: "주요 업무", privacy: "개인정보처리방침", terms: "이용약관",
  },
  en: {
    about: "About", cases: "Checklist", process: "Process", blog: "Blog", offenses: "Offense Types", dispositions: "Disposition Types", contact: "Contact",
    address: "3F Sungwoo Bldg, 324 Toegye-ro, Jung-gu, Seoul",
    addressDetail: "04614, Republic of Korea",
    tel: "Phone",
    hours: "Hours",
    hoursVal: "Mon–Fri 09:30 – 17:30 KST",
    copy: "Law in Korea. All rights reserved.",
    bizName: "Business name", bizRep: "Representative", bizNo: "Business Registration No.",
  },
  ja: {
    about: "紹介", cases: "確認項目", process: "手続き", blog: "ブログ", offenses: "違反の種類", dispositions: "処分の種類", contact: "お問い合わせ",
    address: "ソウル特別市 中区 退渓路 324, 3階 (Sungwoo ビル)",
    addressDetail: "〒04614 大韓民国",
    tel: "電話",
    hours: "営業時間",
    hoursVal: "平日 09:30 – 17:30 KST",
    copy: "Law in Korea. All rights reserved.",
    bizName: "商号", bizRep: "代表", bizNo: "事業者登録番号",
  },
  zh: {
    about: "简介", cases: "确认事项", process: "流程", blog: "博客", offenses: "违规类型", dispositions: "处分类型", contact: "联系咨询",
    address: "首尔特别市 中区 退溪路 324, 3层 (Sungwoo大厦)",
    addressDetail: "邮编 04614，大韩民国",
    tel: "电话",
    hours: "营业时间",
    hoursVal: "周一至周五 09:30 – 17:30 KST",
    copy: "Law in Korea. All rights reserved.",
    bizName: "商号", bizRep: "代表", bizNo: "营业执照号码",
  },
  vi: {
    about: "Giới thiệu", cases: "Cần kiểm tra", process: "Quy trình", blog: "Blog", offenses: "Loại vi phạm", dispositions: "Loại xử lý", contact: "Tư vấn",
    address: "Tầng 3, tòa Sungwoo, 324 Toegye-ro, Jung-gu, Seoul",
    addressDetail: "04614, Đại Hàn Dân Quốc",
    tel: "Điện thoại",
    hours: "Giờ làm việc",
    hoursVal: "Thứ 2–6: 09:30 – 17:30 KST",
    copy: "Law in Korea. All rights reserved.",
    bizName: "Tên doanh nghiệp", bizRep: "Người đại diện", bizNo: "Số đăng ký kinh doanh",
  },
};

function SiteFooter__Raw() {
  const pathname = usePathname();
  const localeMatch = pathname.match(/^\/(ko|en|zh|ja|vi)(\/|$)/);
  const locale = localeMatch ? localeMatch[1] : "ko";
  const t = NAV[locale] || NAV.ko;
  const base = `/${locale}`;

  return (
    <footer style={{ background: "#0a1628", color: "#94a3b8", marginTop: 0 }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "48px 24px 32px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 40 }}>
        {/* 회사 정보 */}
        <div>
          <div style={{ color: "#fff", fontWeight: 700, fontSize: 16, marginBottom: 12 }}>{officeName(locale)}</div>
          <div style={{ fontSize: 13, lineHeight: 1.7 }}>
            <div>{t.address}</div>
            <div>{t.addressDetail}</div>
            <div style={{ marginTop: 8 }}>{t.tel}: 02-309-3107</div>
            <div>{t.hours}: {t.hoursVal}</div>
          </div>
        </div>

        {/* 메뉴 — QA01-FIX2(맥7) 링크 터치 높이 20 → 44px, QA01-FIX3 에서 36px 로(너무 성김). 간격 8 은 링크 높이로 흡수 */}
        <div>
          <div style={{ color: "#fff", fontWeight: 700, fontSize: 14, marginBottom: 12, textTransform: "uppercase" as const, letterSpacing: "0.06em" }}>{t.menuTitle ?? "Menu"}</div>
          <nav style={{ display: "flex", flexDirection: "column" as const, gap: 0 }}>
            {[
              { href: `${base}/`, label: t.about },
              // LAW-PUB-1201 사범심사 준비 도구 → LAW-I18N-PROD-1202 5개 언어
              ...(PREP_LABEL[locale] ? [{ href: `/${locale}/review-prep`, label: PREP_LABEL[locale] }] : []),
              { href: `${base}/offenses`, label: t.offenses },
              { href: `${base}/dispositions`, label: t.dispositions },
              { href: `${base}/cases`, label: t.cases },
              { href: `${base}/process`, label: t.process },
              { href: `${base}/blog`, label: t.blog },
              { href: `${base}/services`, label: CATALOG_LINK_LABEL[locale as keyof typeof CATALOG_LINK_LABEL] ?? CATALOG_LINK_LABEL.ko },
              { href: `${base}/contact`, label: t.contact },
            ].map((item) => (
              <Link key={item.href} href={item.href} style={{ color: "#94a3b8", fontSize: 13, textDecoration: "none", display: "flex", alignItems: "center", minHeight: 36 }}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* 주요 서비스 */}
        <div>
          <div style={{ color: "#fff", fontWeight: 700, fontSize: 14, marginBottom: 12, textTransform: "uppercase" as const, letterSpacing: "0.06em" }}>{t.servicesTitle ?? "Services"}</div>
          <nav style={{ display: "flex", flexDirection: "column" as const, gap: 0 }}>
            {[
              { href: `${base}/offenses/drugs`, label: locale === "ko" ? "마약 사건" : locale === "ja" ? "薬物事件" : locale === "zh" ? "毒品案件" : locale === "vi" ? "Vụ án ma túy" : "Drug Offense" },
              { href: `${base}/offenses/dui`, label: locale === "ko" ? "음주운전" : locale === "ja" ? "飲酒運転" : locale === "zh" ? "酒驾" : locale === "vi" ? "Lái xe say rượu" : "DUI" },
              { href: `${base}/offenses/immigration-fines`, label: locale === "ko" ? "출입국 범칙금" : locale === "ja" ? "犯則金" : locale === "zh" ? "出入境罚款" : locale === "vi" ? "Phạt xuất nhập cảnh" : "Immigration Fines" },
              { href: `${base}/fines`, label: locale === "ko" ? "벌금기준 전체표" : locale === "ja" ? "罰金基準表" : locale === "zh" ? "罚款标准全表" : locale === "vi" ? "Bảng mức phạt" : "Fine Standards" },
              // LAW-PAGES-1207 — 기준표 2종(벌금기준 옆)
              { href: `${base}/entry-ban-periods`, label: locale === "ko" ? "입국금지 기간 기준" : locale === "ja" ? "入国禁止期間の基準" : locale === "zh" ? "禁止入境期间标准" : locale === "vi" ? "Thời hạn cấm nhập cảnh" : "Entry Ban Periods" },
              { href: `${base}/visa-issuance-restrictions`, label: locale === "ko" ? "사증발급 제한 기준" : locale === "ja" ? "査証発給制限基準" : locale === "zh" ? "签证发放限制标准" : locale === "vi" ? "Hạn chế cấp thị thực" : "Visa Certificate Restrictions" },
              { href: `${base}/dispositions/deportation-order`, label: locale === "ko" ? "강제퇴거" : locale === "ja" ? "強制退去" : locale === "zh" ? "强制遣返" : locale === "vi" ? "Trục xuất" : "Deportation" },
              { href: `${base}/dispositions/entry-ban`, label: locale === "ko" ? "입국금지" : locale === "ja" ? "入国禁止" : locale === "zh" ? "禁止入境" : locale === "vi" ? "Cấm nhập cảnh" : "Entry Ban" },
            ].map((item) => (
              <Link key={item.href} href={item.href} style={{ color: "#94a3b8", fontSize: 13, textDecoration: "none", display: "flex", alignItems: "center", minHeight: 36 }}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {/* 사업자 표시 — 전 페이지·전 언어 공통, 값은 lib/constants.ts COMPANY 단일 원천(배포 게이트가 존재를 검사, 맥7 2026-10-03) */}
      <div style={{ borderTop: "1px solid #1e2d47", padding: "16px 24px 0", textAlign: "center" as const, fontSize: 12, color: "#94a3b8", lineHeight: 1.7 }}>
        {t.bizName} {officeName(locale)} · {t.bizRep} {repName(locale)} · {t.bizNo} <span style={{ whiteSpace: "nowrap" }}>{COMPANY.bizRegNo}</span>{/* LAW-L10N-1207B: zh 390 줄갈림 방지 */}
        {/* LAW-L10N-1207 — 외국어 쪽 한국어 공식명은 이 보조 한 줄(작은 글씨)에만 */}
        {officeKoLine(locale) && <div lang="ko" data-ko-official="" style={{ fontSize: 11, color: "#7c8aa0" }}>{officeKoLine(locale)}</div>}
      </div>
      <div style={{ padding: "8px 24px 16px", textAlign: "center" as const, fontSize: 12, color: "#94a3b8" }}>
        © {officeName(locale)} · {t.copy}
        <span style={{ margin: "0 8px" }}>·</span>
        <Link href={`${base}/privacy`} style={{ color: "#94a3b8", textDecoration: "none", display: "inline-block", padding: "6px 4px", margin: "-6px -4px" }}>{t.privacy ?? "Privacy"}</Link>
        <span style={{ margin: "0 8px" }}>·</span>
        <Link href={`${base}/terms`} style={{ color: "#94a3b8", textDecoration: "none", display: "inline-block", padding: "6px 4px", margin: "-6px -4px" }}>{t.terms ?? "Terms"}</Link>
      </div>
    </footer>
  );
}

// CODEWRAP-1124: 체류자격 코드 nowrap 스팬(app/lib/visa-code.tsx)
export default withCodeWrap(SiteFooter__Raw);
