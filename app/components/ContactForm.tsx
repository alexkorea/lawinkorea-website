"use client";

import { useState } from "react";
import { ACCENT, COMPANY } from "../lib/constants";
import { trackFormSuccess } from "../lib/inquiry-track";
import { showDone } from "../lib/show-done";

// /api/contact 는 계속 살아 있었는데 이것을 부르는 UI 가 사이트 어디에도 없었다
// (2026-09-22 실측: 저장소·라이브 모두 <form> 0개). 상담 페이지는 "아래 양식으로"
// 라고 안내만 하고 양식이 없어서 문의가 애초에 들어올 수 없었다.

const LOCALES = ["ko", "en", "ja", "zh", "vi"] as const;
type L = (typeof LOCALES)[number];

type Copy = {
  name: string;
  email: string;
  phone: string;
  caseType: string;
  caseTypes: string[];
  nationality: string;
  title: string;
  oneOfLabel: string;
  message: string;
  submit: string;
  sending: string;
  ok: string;
  fail: string;
  badEmail: string;
  required: string;
  oneOf: string;
  requiredMessage: string;
  privacy: string;
  consent: { title: string; items: [string, string][]; notice: [string, string]; policy: string };
};

const COPY: Record<L, Copy> = {
  ko: {
    name: "성함",
    email: "이메일",
    phone: "연락처",
    caseType: "사건 유형",
    caseTypes: ["선택해 주세요", "음주운전 (DUI)", "마약 사건", "보이스피싱", "불법취업", "성범죄", "비자 거절", "강제퇴거", "입국금지 해제", "영주권/국적", "형사사건", "기타"],
    nationality: "국적",
    title: "제목 (선택)",
    oneOfLabel: "(둘 중 하나 필수)",
    message: "상황 설명",
    submit: "상담 신청",
    sending: "접수 중…",
    ok: "접수되었습니다. 영업일 기준 1일 이내에 회신드립니다.",
    fail: `접수에 실패했습니다. ${COMPANY.phone} 로 연락해 주세요.`,
    badEmail: "이메일을 확인해 주세요.",
    required: "성함과 연락처(이메일 또는 전화번호)를 입력해 주세요.",
    oneOf: "* 표시는 필수입니다. 이메일과 연락처는 둘 중 하나만 적어도 됩니다(1개 필수).",
    requiredMessage: "문의내용을 10자 이상 입력해 주세요.",
    privacy: "입력하신 정보는 상담 회신 목적으로만 사용됩니다.",
    consent: { title: "개인정보 수집·이용 안내", items: [["수집 항목", "성함, 이메일, 연락처, 사건 유형, 국적, 제목, 상황 설명"], ["수집 목적", "상담 문의 접수 및 회신"], ["보유 기간", "상담 완료 후 1년 보관 후 파기"]], notice: ["문의 답변을 위해 이름·연락처를 수집하며 ", "에 따라 처리합니다."], policy: "개인정보처리방침" },
  },
  en: {
    name: "Name",
    email: "Email",
    phone: "Phone",
    caseType: "Case type",
    caseTypes: ["Please select", "DUI", "Drug case", "Voice phishing", "Illegal employment", "Sex offense", "Visa denied", "Deportation", "Entry ban relief", "Permanent residency / Nationality", "Criminal case", "Other"],
    nationality: "Nationality",
    title: "Subject (optional)",
    oneOfLabel: "(one of the two required)",
    message: "Describe your situation",
    submit: "Request consultation",
    sending: "Sending…",
    ok: "Received. We will reply within one business day.",
    fail: `Submission failed. Please call ${COMPANY.phoneIntl}.`,
    badEmail: "Please check your email address.",
    required: "Please enter your name and either an email or a phone number.",
    oneOf: "* Required. For email and phone, filling in just one of the two is enough (one is required).",
    requiredMessage: "Please describe your situation in at least 10 characters.",
    privacy: "Your information is used only to reply to this inquiry.",
    consent: { title: "How we use your personal information", items: [["Items", "name, email, phone, case type, nationality, subject, description of your situation"], ["Purpose", "receiving and replying to your consultation request"], ["Retention", "kept for 1 year after the consultation ends, then destroyed"]], notice: ["We collect your name and contact details to answer your inquiry and handle them under our ", "."], policy: "Privacy Policy" },
  },
  ja: {
    name: "お名前",
    email: "メールアドレス",
    phone: "連絡先",
    caseType: "案件の種類",
    caseTypes: ["選択してください", "飲酒運転 (DUI)", "麻薬事件", "ボイスフィッシング", "不法就労", "性犯罪", "ビザ却下", "強制退去", "入国禁止解除", "永住権・国籍", "刑事事件", "その他"],
    nationality: "国籍",
    title: "件名（任意）",
    oneOfLabel: "（どちらか一方必須）",
    message: "状況のご説明",
    submit: "相談を申し込む",
    sending: "送信中…",
    ok: "受け付けました。1営業日以内にご返信いたします。",
    fail: `送信に失敗しました。${COMPANY.phoneIntl} までご連絡ください。`,
    badEmail: "メールアドレスをご確認ください。",
    required: "お名前と連絡先（メールまたは電話番号）をご入力ください。",
    oneOf: "* は必須です。メールと連絡先はどちらか一方だけで構いません（1つは必須）。",
    requiredMessage: "お問い合わせ内容を10文字以上ご入力ください。",
    privacy: "ご入力いただいた情報はご返信の目的にのみ使用します。",
    consent: { title: "個人情報の収集・利用について", items: [["収集項目", "お名前、メール、連絡先、事件の種類、国籍、件名、状況の説明"], ["収集目的", "ご相談の受付および回答"], ["保有期間", "相談終了後1年間保管後に破棄"]], notice: ["ご回答のためにお名前・連絡先を収集し、", "に従って取り扱います。"], policy: "個人情報処理方針" },
  },
  zh: {
    name: "姓名",
    email: "邮箱",
    phone: "联系方式",
    caseType: "案件类型",
    caseTypes: ["请选择", "酒驾 (DUI)", "毒品案件", "电信诈骗", "非法就业", "性犯罪", "签证拒签", "强制出境", "解除入境禁止", "永居/国籍", "刑事案件", "其他"],
    nationality: "国籍",
    title: "标题（选填）",
    oneOfLabel: "（二选一必填）",
    message: "情况说明",
    submit: "申请咨询",
    sending: "提交中…",
    ok: "已收到。我们将在一个工作日内回复。",
    fail: `提交失败，请拨打 ${COMPANY.phoneIntl}。`,
    badEmail: "请检查您的邮箱地址。",
    required: "请填写姓名和联系方式（邮箱或电话）。",
    oneOf: "* 为必填项。邮箱和联系方式填写其中一项即可（至少一项必填）。",
    requiredMessage: "请填写至少 10 个字的咨询内容。",
    privacy: "您填写的信息仅用于回复本次咨询。",
    consent: { title: "个人信息收集·使用说明", items: [["收集项目", "姓名、邮箱、联系电话、案件类型、国籍、标题、情况说明"], ["收集目的", "受理并回复咨询"], ["保留期限", "咨询结束后保存1年后销毁"]], notice: ["为回复咨询，我们收集您的姓名和联系方式，并依照", "处理。"], policy: "个人信息处理方针" },
  },
  vi: {
    name: "Họ và tên",
    email: "Email",
    phone: "Số điện thoại",
    caseType: "Loại vụ việc",
    caseTypes: ["Vui lòng chọn", "Lái xe khi say rượu (DUI)", "Vụ việc ma túy", "Lừa đảo qua điện thoại", "Làm việc bất hợp pháp", "Tội phạm tình dục", "Từ chối visa", "Trục xuất", "Gỡ lệnh cấm nhập cảnh", "Thường trú / Quốc tịch", "Vụ án hình sự", "Khác"],
    nationality: "Quốc tịch",
    title: "Tiêu đề (không bắt buộc)",
    oneOfLabel: "(bắt buộc một trong hai)",
    message: "Mô tả tình huống",
    submit: "Gửi yêu cầu tư vấn",
    sending: "Đang gửi…",
    ok: "Đã tiếp nhận. Chúng tôi sẽ phản hồi trong vòng 1 ngày làm việc.",
    fail: `Gửi không thành công. Vui lòng gọi ${COMPANY.phoneIntl}.`,
    badEmail: "Vui lòng kiểm tra lại địa chỉ email.",
    required: "Vui lòng nhập họ tên và email hoặc số điện thoại.",
    oneOf: "* là bắt buộc. Email và số điện thoại chỉ cần điền một trong hai (bắt buộc ít nhất một).",
    requiredMessage: "Vui lòng mô tả tình huống với ít nhất 10 ký tự.",
    privacy: "Thông tin của bạn chỉ được dùng để phản hồi yêu cầu này.",
    consent: { title: "Thông tin về việc thu thập và sử dụng dữ liệu cá nhân", items: [["Thông tin thu thập", "họ tên, email, số điện thoại, loại vụ việc, quốc tịch, tiêu đề, mô tả tình huống"], ["Mục đích", "tiếp nhận và phản hồi yêu cầu tư vấn"], ["Thời gian lưu giữ", "lưu 1 năm sau khi kết thúc tư vấn, sau đó hủy"]], notice: ["Chúng tôi thu thập họ tên và thông tin liên hệ để trả lời yêu cầu của bạn và xử lý theo ", "."], policy: "Chính sách bảo mật" },
  },
};

const labelStyle = { display: "block", fontSize: 14, fontWeight: 600, color: ACCENT.text, marginBottom: 6 } as const;
const fieldStyle = {
  width: "100%",
  padding: "11px 13px",
  fontSize: 15,
  color: ACCENT.text,
  border: `1px solid ${ACCENT.borderSoft}`,
  borderRadius: 8,
  background: "#fff",
  boxSizing: "border-box" as const,
};

export default function ContactForm({ locale }: { locale: string }) {
  const l: L = (LOCALES as readonly string[]).includes(locale) ? (locale as L) : "ko";
  const c = COPY[l];
  const [state, setState] = useState<"idle" | "sending" | "ok" | "fail">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return;
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") ?? "").trim();
    const email = String(fd.get("email") ?? "").trim();
    const contact = String(fd.get("contact") ?? "").trim();
    const message = String(fd.get("message") ?? "").trim();
    if (!name || (!email && !contact)) {
      setError(c.required);
      setState("fail");
      return;
    }
    // 서버도 10자 미만을 400 으로 막는다. 여기서 먼저 걸러야 사용자가
    // 제출 실패 대신 어느 칸이 문제인지 바로 안다.
    if (message.length < 10) {
      setError(c.requiredMessage);
      setState("fail");
      return;
    }
    setError("");
    setState("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          contact,
          caseType: String(fd.get("caseType") ?? ""),
          nationality: String(fd.get("nationality") ?? "").trim(),
          title: String(fd.get("title") ?? "").trim(),
          message,
          // 허니팟. input 이름을 "website" 로 두면 브라우저 자동완성이 숨은 칸을
          // 채워버려 사람이 낸 문의가 스팸으로 분류된다(2026-09-22). 이름은
          // 자동완성 휴리스틱에 걸리지 않는 것으로 쓰고, 서버 계약(website)만 유지한다.
          website: String(fd.get("cf_ref_code") ?? ""),
          locale: l,
          source: "lawinkorea.com/contact",
        }),
      });
      // 서버는 '한 경로라도 성공' 이면 200 을 준다. 응답을 반드시 확인한다.
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        // 서버 문구는 한국어뿐이다 — 다른 언어 화면에서는 그 언어로, 이메일 형식 문제면 이메일을, 그 밖에는 전화 안내를 띄운다
        setError((l === "ko" && body?.error) || (body?.code === "invalid_email" ? c.badEmail : c.fail));
        setState("fail");
        return;
      }
      trackFormSuccess(); // GA4-INQ2-1219: 접수 성공(res.ok)일 때만
      setState("ok");
    } catch {
      setError(c.fail);
      setState("fail");
    }
  }

  if (state === "ok") {
    return (
      <div ref={showDone} role="status" style={{ border: `1px solid ${ACCENT.primary}`, background: ACCENT.soft, borderRadius: 10, padding: "20px 24px", color: ACCENT.navy, fontSize: 15, lineHeight: 1.7 }}>
        {c.ok}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} style={{ border: `1px solid ${ACCENT.border}`, borderRadius: 10, padding: "24px", background: "#fff" }}>
      {/* BEYE-1008-FIX #15: 회신 수단 1개 필수를 화면에 표시(검사는 위 onSubmit·서버 /api/contact 가 이미 한다). 동의 체크는 계속 없음. */}
      <p id="cf-oneof" style={{ fontSize: 13, color: ACCENT.textMuteSoft, margin: "0 0 14px", lineHeight: 1.6 }}>{c.oneOf}</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 16 }}>
        <div>
          <label style={labelStyle} htmlFor="cf-name">{c.name} *</label>
          <input id="cf-name" name="name" required style={fieldStyle} autoComplete="name" />
        </div>
        <div>
          <label style={labelStyle} htmlFor="cf-email">{c.email} {c.oneOfLabel}</label>
          <input id="cf-email" name="email" type="email" style={fieldStyle} autoComplete="email" aria-describedby="cf-oneof" />
        </div>
        <div>
          <label style={labelStyle} htmlFor="cf-contact">{c.phone} {c.oneOfLabel}</label>
          <input id="cf-contact" name="contact" style={fieldStyle} autoComplete="tel" aria-describedby="cf-oneof" />
        </div>
        <div>
          <label style={labelStyle} htmlFor="cf-case">{c.caseType}</label>
          <select id="cf-case" name="caseType" defaultValue="" style={fieldStyle}>
            <option value="">{c.caseTypes[0]}</option>
            {c.caseTypes.slice(1).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label style={labelStyle} htmlFor="cf-nationality">{c.nationality}</label>
          <input id="cf-nationality" name="nationality" style={fieldStyle} autoComplete="country-name" />
        </div>
      </div>

      {/* QA1014-FIX L5(맥7 2026-10-15) — 제목 칸(필수 아님). 동의 체크박스는 넣지 않는다(보스 msg 2746) */}
      <div style={{ marginBottom: 16 }}>
        <label style={labelStyle} htmlFor="cf-title">{c.title}</label>
        <input id="cf-title" name="title" maxLength={120} style={fieldStyle} />
      </div>

      <div style={{ marginBottom: 16 }}>
        <label style={labelStyle} htmlFor="cf-message">{c.message} *</label>
        <textarea id="cf-message" name="message" rows={6} required minLength={10} style={{ ...fieldStyle, resize: "vertical" }} />
      </div>

      {/* 허니팟 — 사람에게는 보이지 않는다. 채워져 오면 서버가 [스팸의심] 을 달아
          관리자에게만 보내고 CRM 저장을 건너뛴다(조용히 버리지 않는다). */}
      <input
        name="cf_ref_code"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
      />

      {/* QA01-FIX2(맥7): 개인정보 수집·이용 안내. CONSENT-OPT-ALL(보스 2746·2748, 2026-10-07): 동의 체크 필수 폐지 —
          고객이 체크를 못 보고 제출이 막혔다. 체크박스 없이 안내문(data-privacy-notice)만 둔다. 다시 required 체크로 되돌리지 말 것. */}
      <div style={{ border: `1px solid ${ACCENT.border}`, borderRadius: 8, background: "#f8f9fb", padding: "14px 16px", marginBottom: 16, fontSize: 13, lineHeight: 1.65, color: ACCENT.textMuteSoft }}>
        <p style={{ fontWeight: 700, color: ACCENT.navy, margin: "0 0 6px" }}>{c.consent.title}</p>
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {c.consent.items.map(([k, v]) => (
            <li key={k}><strong style={{ fontWeight: 600, color: ACCENT.navy }}>{k}</strong>: {v}</li>
          ))}
        </ul>
        <p data-privacy-notice style={{ margin: "6px 0 0" }}>
          {c.consent.notice[0]}
          <a href={`/${l}/privacy`} style={{ color: ACCENT.primary, fontWeight: 600, display: "inline-block", paddingBlock: 4 }}>{c.consent.policy}</a>
          {c.consent.notice[1]}
        </p>
      </div>

      {state === "fail" && error && (
        <p style={{ color: "#b3261e", fontSize: 14, margin: "0 0 14px" }}>{error}</p>
      )}

      <button
        type="submit"
        disabled={state === "sending"}
        style={{
          background: state === "sending" ? ACCENT.borderSoft : ACCENT.primary,
          color: "#fff",
          border: "none",
          borderRadius: 8,
          padding: "13px 28px",
          fontSize: 16,
          fontWeight: 700,
          cursor: state === "sending" ? "default" : "pointer",
        }}
      >
        {state === "sending" ? c.sending : c.submit}
      </button>

      <p style={{ color: ACCENT.textMuteSoft, fontSize: 13, margin: "14px 0 0" }}>{c.privacy}</p>
    </form>
  );
}
