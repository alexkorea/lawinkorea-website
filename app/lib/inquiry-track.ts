// GA4-INQ2-1219(맥7): 문의 측정 — GA4-INQ-1219(f4·f6·hv·kocation) 와 같은 이벤트 이름·판정. 화면·연락처는 건드리지 않는다.
// inquiry_click {method: kakao|phone|email|form|line|wechat|whatsapp|zalo, page: 경로} — 문의 링크 클릭(문서 전체 위임, 캡처 단계).
//   form = 같은 사이트 (로캘)/contact 로 가는 링크. 순수 '#' 링크는 제외.
// form_submit_success {method: form, page} — 접수 API 가 성공(res.ok)일 때만 trackFormSuccess() 로 보낸다.
// INQ-TRACK-FIX7-1221(krtax c58925c 와 같은 수정): 가운데 버튼 새 탭(auxclick button===1)도 1건, 오른쪽(2) 등은 안 셈.
export const INQUIRY_TRACK_JS = "(function(){if(window.__inqTrack)return;window.__inqTrack=1;function H(s,x){return s===x||s.slice(-x.length-1)==='.'+x}function W(s){return s.toLowerCase().replace(/^www\\./,'')}function K(a){var h=(a.getAttribute('href')||'').trim(),l=h.toLowerCase(),u,s;if(!h)return'';if(l.indexOf('tel:')===0)return'phone';if(l.indexOf('mailto:')===0)return'email';try{u=new URL(h,location.href)}catch(e){return''}s=u.hostname.toLowerCase();if(/^(pf|open|qr|talk)\\.kakao\\.com$/.test(s))return'kakao';if(H(s,'line.me')||H(s,'lin.ee'))return'line';if(H(s,'wechat.com')||H(s,'weixin.qq.com'))return'wechat';if(H(s,'wa.me')||H(s,'whatsapp.com'))return'whatsapp';if(H(s,'zalo.me'))return'zalo';if(/^https?:$/.test(u.protocol)&&W(s)===W(location.hostname)){if(u.pathname.indexOf('/cdn-cgi/l/email-protection')===0)return'email';if(h.charAt(0)!=='#'&&/^(\\/[a-z]{2}(-[a-z]{2,4})?)?\\/contact\\/?$/i.test(u.pathname))return'form'}return''}function C(e){var t=e.target,a=t&&t.closest?t.closest('a[href]'):null,k;if(e.type==='auxclick'&&e.button!==1)return;if(!a)return;k=K(a);if(k&&typeof gtag==='function')gtag('event','inquiry_click',{method:k,page:location.pathname})}document.addEventListener('click',C,true);document.addEventListener('auxclick',C,true)})();";

export function trackFormSuccess(): void {
  if (typeof window === "undefined") return;
  const g = (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag;
  if (typeof g === "function") g("event", "form_submit_success", { method: "form", page: window.location.pathname });
}
