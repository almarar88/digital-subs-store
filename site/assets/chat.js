/* Code store support chat — limited AI answers (store only) + complaint filing.
   AI: Cloudflare Worker proxy (STORE_CONFIG.chatUrl). Complaints: Supabase RPC file_complaint (insert-only for the public). */
(() => {
const C = window.STORE_CONFIG;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lang = () => (window.STORE && window.STORE.lang) || localStorage.getItem('ss_lang') || 'ar';
const T = {
  ar: { title: 'مساعد متجر كود', sub: 'يجاوب عن المتجر ويسجّل الشكاوى', tip: 'تحتاج مساعدة؟', ph: 'اكتب سؤالك…', send: 'إرسال', close: 'إغلاق',
    hello: 'هلا والله! أنا مساعد متجر كود 👋\nأقدر أجاوبك عن منتجات المتجر وأسعاره وطريقة الطلب، وأسجّل لك أي شكوى وتوصل للإدارة مباشرة.',
    note: 'مساعد آلي بإجابات محدودة — قد يخطئ. الأسعار والشروط النهائية يؤكدها المتجر.',
    chips: ['كيف أطلب؟', 'كم سعر نتفليكس؟', 'وش طرق الدفع؟', 'أبي أقدّم شكوى'],
    cTitle: 'تسجيل شكوى', cHint: 'توصل شكواك لإدارة المتجر مباشرة.', name: 'الاسم', phone: 'رقم الجوال (واتساب)', order: 'رقم الطلب (اختياري)', msg: 'وش المشكلة؟',
    review: 'مراجعة', cancel: 'إلغاء', confirmT: 'تأكد من البيانات', confirm: 'تأكيد وإرسال', edit: 'تعديل',
    done: 'تم تسجيل شكواك ✅', doneSub: 'رقمها المرجعي:', doneNext: 'وصلت لإدارة المتجر، وبيتواصلون معك على رقمك. احتفظ بالرقم للمتابعة.',
    eName: 'اكتب اسمك', ePhone: 'رقم الجوال غير صحيح', eMsg: 'اكتب تفاصيل المشكلة (5 أحرف على الأقل)', eMany: 'سجلت شكاوى كثيرة خلال ساعة، جرّب لاحقاً.', eGen: 'تعذّر الإرسال، حاول مرة ثانية.',
    cancelled: 'تم إلغاء تسجيل الشكوى. إذا احتجت شي ثاني أنا هنا.', wa: 'تواصل عبر واتساب', offline: 'ما قدرت أوصل للمساعد الحين. تقدر تسجل شكوى من الزر تحت.', },
  en: { title: 'Code Store Assistant', sub: 'Store questions & complaints', tip: 'Need help?', ph: 'Type your question…', send: 'Send', close: 'Close',
    hello: 'Hi! I’m the Code store assistant 👋\nI can answer questions about our products, prices and how to order — and log any complaint straight to the store team.',
    note: 'Automated assistant with limited answers — it can make mistakes. The store confirms final prices and terms.',
    chips: ['How do I order?', 'Netflix price?', 'Payment methods?', 'File a complaint'],
    cTitle: 'File a complaint', cHint: 'It goes straight to the store team.', name: 'Name', phone: 'Mobile (WhatsApp)', order: 'Order number (optional)', msg: 'What went wrong?',
    review: 'Review', cancel: 'Cancel', confirmT: 'Check your details', confirm: 'Confirm & send', edit: 'Edit',
    done: 'Complaint logged ✅', doneSub: 'Reference number:', doneNext: 'The store team has it and will contact you on your number. Keep this reference.',
    eName: 'Enter your name', ePhone: 'Invalid mobile number', eMsg: 'Describe the problem (min 5 characters)', eMany: 'Too many complaints in the last hour — try later.', eGen: 'Couldn’t send. Please try again.',
    cancelled: 'Complaint cancelled. I’m here if you need anything else.', wa: 'Contact on WhatsApp', offline: 'I can’t reach the assistant right now. You can still file a complaint below.' }
};
const t = k => T[lang()][k];
const KEY = 'tz_chat_v1';
let hist = JSON.parse(sessionStorage.getItem(KEY) || '[]');   // [{role, content}]
const save = () => sessionStorage.setItem(KEY, JSON.stringify(hist.slice(-30)));
let busy = false, built = false, complaintOpen = false;

function linkify(s) {
  return esc(s).replace(/#\/p\/([a-z0-9-]+)/g, (m, slug) => {
    const p = (window.STORE?.products || []).find(x => x.slug === slug);
    const name = p ? (lang() === 'en' ? p.name_en : p.name_ar) : slug;
    return `<a href="#/p/${slug}" data-close>${esc(name)}</a>`;
  }).replace(/#\/(how|faq|terms|refund|cart|all)\b/g, (m, k) => `<a href="#/${k}" data-close>${k === 'how' ? (lang() === 'en' ? 'How to order' : 'طريقة الطلب') : k === 'refund' ? (lang() === 'en' ? 'Refund policy' : 'سياسة الاسترجاع') : k === 'terms' ? (lang() === 'en' ? 'Terms' : 'الشروط') : k === 'faq' ? (lang() === 'en' ? 'FAQ' : 'الأسئلة الشائعة') : m}</a>`);
}
function build() {
  if (built) { relabel(); return; } built = true;
  document.body.insertAdjacentHTML('beforeend', `
   <button class="cw-fab" id="cwFab" aria-haspopup="dialog" aria-controls="cw">${icon('chat', 26)}<span class="dot"></span><span class="tip" id="cwTip"></span></button>
   <div class="cw-scrim" id="cwScrim"></div>
   <section class="cw" id="cw" role="dialog" aria-modal="true" aria-labelledby="cwTitle">
     <div class="cw-grab"></div>
     <header class="cw-h"><span class="av">${window.BRAND ? window.BRAND.mono('cw') : ''}</span><div class="tt"><b id="cwTitle"></b><small id="cwSub"></small></div><button class="nbtn" id="cwX">${icon('close', 20)}</button></header>
     <div class="cw-b" id="cwB" aria-live="polite"></div>
     <div class="cw-chips" id="cwChips"></div>
     <div class="cw-note" id="cwNote"></div>
     <form class="cw-f" id="cwF"><textarea id="cwIn" rows="1" maxlength="400" enterkeyhint="send"></textarea><button class="cw-send" id="cwSend" disabled>${icon('up', 20)}</button></form>
   </section>`);
  $('#cwFab').onclick = open; $('#cwX').onclick = close; $('#cwScrim').onclick = close;
  $('#cwF').onsubmit = e => { e.preventDefault(); ask($('#cwIn').value); };
  const ta = $('#cwIn');
  ta.oninput = () => { ta.style.height = 'auto'; ta.style.height = Math.min(110, ta.scrollHeight) + 'px'; $('#cwSend').disabled = !ta.value.trim() || busy; };
  ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(ta.value); } };
  $('#cwB').onclick = e => { if (e.target.closest('[data-close]') && innerWidth < 600) close(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('cw-open')) close(); });
  relabel();
  setTimeout(() => { const tip = $('#cwTip'); if (!sessionStorage.getItem('tz_tip')) { tip.classList.add('on'); setTimeout(() => tip.classList.remove('on'), 4000); sessionStorage.setItem('tz_tip', 1); } }, 2500);
}
function relabel() {
  $('#cwTitle').textContent = t('title'); $('#cwSub').textContent = t('sub'); $('#cwTip').textContent = t('tip');
  $('#cwIn').placeholder = t('ph'); $('#cwSend').setAttribute('aria-label', t('send')); $('#cwX').setAttribute('aria-label', t('close')); $('#cwFab').setAttribute('aria-label', t('title'));
  $('#cwNote').textContent = t('note');
  $('#cwChips').innerHTML = t('chips').map((c, i) => `<button type="button" data-i="${i}">${esc(c)}</button>`).join('');
  $('#cwChips').onclick = e => { const b = e.target.closest('button'); if (!b) return; +b.dataset.i === 3 ? (pushUser(b.textContent), botSay(lang() === 'en' ? 'Sure — fill in the form below and I’ll send it to the store team.' : 'أكيد، عبّ النموذج تحت وأرسله لإدارة المتجر.'), complaintForm()) : ask(b.textContent); };
  renderAll();
}
function renderAll() {
  const b = $('#cwB'); b.innerHTML = `<div class="msg bot">${linkify(t('hello'))}</div>` + hist.map(m => `<div class="msg ${m.role === 'user' ? 'me' : 'bot'}">${m.role === 'user' ? esc(m.content) : linkify(m.content)}</div>`).join('');
  complaintOpen = false; scroll();
}
const scroll = () => { const b = $('#cwB'); requestAnimationFrame(() => b.scrollTo({ top: b.scrollHeight, behavior: 'smooth' })); };
function open() { build(); $('#cw').classList.add('open'); document.body.classList.add('cw-open'); if (innerWidth >= 600) setTimeout(() => $('#cwIn').focus(), 300); scroll(); }
function close() { $('#cw').classList.remove('open'); document.body.classList.remove('cw-open'); $('#cwFab').focus({ preventScroll: true }); }
function add(html, cls) { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; $('#cwB').appendChild(d); scroll(); return d; }
function pushUser(text) { hist.push({ role: 'user', content: text }); save(); add(esc(text), 'msg me'); }
function botSay(text) { hist.push({ role: 'assistant', content: text }); save(); add(linkify(text), 'msg bot'); }

async function ask(text) {
  text = String(text || '').trim().slice(0, 400); if (!text || busy) return;
  const ta = $('#cwIn'); ta.value = ''; ta.style.height = 'auto'; $('#cwSend').disabled = true;
  pushUser(text); busy = true;
  const typing = add('<i></i><i></i><i></i>', 'typing');
  let data;
  try {
    const r = await fetch(C.chatUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang: lang(), messages: hist.slice(-6) }) });
    data = await r.json();
    if (!r.ok && !data.reply) throw new Error(data.error || r.status);
    if (r.status === 429 && lang() === 'en' && data.reply_en) data.reply = data.reply_en;
  } catch (e) { data = { reply: t('offline'), action: 'complaint' }; }
  typing.remove(); busy = false;
  botSay(data.reply);
  if (data.action === 'complaint') complaintForm(text);
  if (data.action === 'whatsapp' && window.STORE?.settings?.whatsapp) add(`<a class="btn wa" style="height:40px;font-size:14px" target="_blank" rel="noopener" href="https://wa.me/${String(window.STORE.settings.whatsapp).replace(/\D/g, '')}">${icon('wa', 18)} ${t('wa')}</a>`, 'msg sys');
}

function complaintForm(prefill = '', vals = null) {
  if (complaintOpen) { scroll(); return; } complaintOpen = true;
  const saved = JSON.parse(localStorage.getItem('ss_customer') || '{}');
  const v = vals || { name: saved.name || '', phone: saved.phone || '', order: '', msg: prefill && !/^(أبي أقدّم شكوى|file a complaint)$/i.test(prefill) ? prefill : '' };
  const card = add(`<h4>${icon('doc', 18)} ${t('cTitle')}</h4><p class="hint">${t('cHint')}</p>
    <label class="lb">${t('name')}</label><input class="field" data-k="name" autocomplete="name" maxlength="80" value="${esc(v.name)}">
    <label class="lb">${t('phone')}</label><input class="field" data-k="phone" type="tel" inputmode="tel" dir="ltr" placeholder="+971 5X XXX XXXX" autocomplete="tel" maxlength="20" value="${esc(v.phone)}">
    <label class="lb">${t('order')}</label><input class="field" data-k="order" dir="ltr" inputmode="numeric" placeholder="#1001" maxlength="30" value="${esc(v.order)}">
    <label class="lb">${t('msg')}</label><textarea class="field" data-k="msg" maxlength="1500">${esc(v.msg)}</textarea>
    <p class="err"></p><div class="row"><button type="button" class="btn" data-a="review">${t('review')}</button><button type="button" class="btn ghost" data-a="cancel">${t('cancel')}</button></div>`, 'cc');
  const val = () => Object.fromEntries([...card.querySelectorAll('[data-k]')].map(i => [i.dataset.k, i.value.trim()]));
  card.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'cancel') { card.remove(); complaintOpen = false; botSay(t('cancelled')); return; }
    const x = val(); x.phone = x.phone.replace(/[^\d+ ]/g, ''); const err = card.querySelector('.err');
    if (x.name.length < 2) return (err.textContent = t('eName'));
    if (!/^[+0-9 ]{7,20}$/.test(x.phone)) return (err.textContent = t('ePhone'));
    if (x.msg.length < 5) return (err.textContent = t('eMsg'));
    card.remove(); complaintOpen = false; confirmCard(x);
  };
}
function confirmCard(x) {
  complaintOpen = true;
  const card = add(`<h4>${icon('check', 18)} ${t('confirmT')}</h4><dl><dt>${t('name')}</dt><dd>${esc(x.name)}</dd><dt>${t('phone')}</dt><dd dir="ltr" style="text-align:start">${esc(x.phone)}</dd><dt>${t('order')}</dt><dd>${esc(x.order || '—')}</dd><dt>${t('msg')}</dt><dd>${esc(x.msg)}</dd></dl>
    <p class="err"></p><div class="row"><button type="button" class="btn" data-a="send">${t('confirm')}</button><button type="button" class="btn ghost" data-a="edit">${t('edit')}</button></div>`, 'cc');
  card.onclick = async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'edit') { card.remove(); complaintOpen = false; complaintForm('', x); return; }
    const btn = card.querySelector('[data-a=send]'); btn.disabled = true; const err = card.querySelector('.err'); err.textContent = '';
    try {
      const r = await fetch(`${C.supabaseUrl}/rest/v1/rpc/file_complaint`, { method: 'POST', headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_name: x.name, p_phone: x.phone, p_message: x.msg, p_order_ref: x.order || null, p_lang: lang() }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || 'err');
      localStorage.setItem('ss_customer', JSON.stringify({ ...JSON.parse(localStorage.getItem('ss_customer') || '{}'), name: x.name, phone: x.phone }));
      card.remove(); complaintOpen = false;
      add(`<h4>${t('done')}</h4><p class="hint">${t('doneSub')}</p><div class="ref">#${d.ref_no}</div><p class="hint" style="margin-top:6px">${t('doneNext')}</p>`, 'cc');
      hist.push({ role: 'assistant', content: `${t('done')} ${t('doneSub')} #${d.ref_no}` }); save();
      // owner notification (server-side; does nothing until a channel is configured)
      fetch(C.notifyUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${C.anonJwt}`, apikey: C.anonJwt }, body: JSON.stringify({ id: d.id }) }).catch(() => {});
    } catch (z) { err.textContent = /too_many/.test(z.message) ? t('eMany') : t('eGen'); btn.disabled = false; }
  };
}
const boot = () => build();
if (window.STORE) boot(); else addEventListener('store:ready', boot, { once: true });
addEventListener('store:lang', () => built && relabel());
})();
