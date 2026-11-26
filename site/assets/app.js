/* Digital Subscriptions Store — storefront (vanilla JS, hash router) */
(() => {
const C = window.STORE_CONFIG;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app = $('#app');

/* ---------- i18n ---------- */
const T = {
 ar:{home:'الرئيسية',all:'كل المنتجات',cats:'الأقسام',how:'طريقة الطلب',faq:'الأسئلة الشائعة',terms:'الشروط والأحكام',refund:'سياسة الاسترجاع',cart:'السلة',
  heroEyebrow:'اشتراكات رقمية',heroCta:'تسوّق الآن',heroCta2:'كيف أطلب؟',from:'يبدأ من',buy:'اشترِ',view:'التفاصيل',
  featured:'الأكثر طلباً',featuredSub:'مختارات من المتجر.',browse:'تصفّح حسب القسم',seeAll:'عرض الكل',
  f1:'تسليم رقمي',f1d:'تصلك تفاصيل التفعيل رقمياً بعد تأكيد الطلب.',f2:'دفع واضح',f2d:'السعر بالدرهم الإماراتي، والإجمالي يظهر قبل الطلب.',f3:'دعم عبر واتساب',f3d:'تابع طلبك وتواصل معنا مباشرة.',f4:'بياناتك محمية',f4d:'نطلب فقط ما نحتاجه لتسليم طلبك.',
  why:'ليش تطلب من عندنا؟',steps:'أربع خطوات وبس.',s1:'اختر الاشتراك',s1d:'حدد الخدمة والمدة المناسبة.',s2:'أضفه للسلة',s2d:'تقدر تطلب أكثر من اشتراك مرة وحدة.',s3:'أرسل الطلب',s3d:'يوصلنا طلبك برقم مرجعي عبر واتساب.',s4:'استلم التفعيل',s4d:'بعد تأكيد الدفع نرسل لك التفاصيل.',
  choosePlan:'اختر المدة',qty:'الكمية',addCart:'أضف إلى السلة',added:'أُضيف إلى السلة',desc:'الوصف',delivery:'طريقة التسليم',sample:'بيانات تجريبية',
  sampleNote:'هذا منتج وسعر تجريبيان لعرض شكل المتجر فقط. يُعدَّل أو يُحذف من لوحة التحكم.',soldout:'نفدت الكمية',
  sampleBar:'⚠︎ المتجر في وضع التجربة: المنتجات والأسعار المعروضة أمثلة وليست عروضاً حقيقية.',
  cartEmpty:'سلتك فاضية.',continue:'تابع التسوّق',subtotal:'المجموع',total:'الإجمالي',checkout:'إتمام الطلب',remove:'حذف',
  yourInfo:'بياناتك',name:'الاسم',phone:'رقم الجوال (واتساب)',email:'البريد الإلكتروني (اختياري)',notes:'ملاحظات (اختياري)',payMethod:'طريقة الدفع',
  payWa:'الطلب عبر واتساب',payWaD:'نرسل لك رابط أو تفاصيل الدفع على واتساب.',payCard:'بطاقة (Apple Pay / Visa)',payCardD:'قريباً',
  placeOrder:'أرسل الطلب عبر واتساب',agree:'بإرسال الطلب أنت توافق على',and:'و',
  errName:'اكتب اسمك',errPhone:'اكتب رقم جوال صحيح',errGeneric:'تعذّر إرسال الطلب، حاول مرة ثانية.',errStock:'أحد المنتجات نفد، حدّث السلة.',errUnavailable:'أحد المنتجات لم يعد متاحاً.',
  orderDone:'تم استلام طلبك',orderNo:'رقم الطلب',openWa:'افتح واتساب وأرسل الطلب',waMissing:'رقم واتساب المتجر لم يُضبط بعد. احتفظ برقم طلبك وسيتواصل معك المتجر.',
  nextSteps:'الخطوات الجاية',ns1:'اضغط الزر وأرسل رسالة الطلب الجاهزة على واتساب.',ns2:'نرد عليك بتفاصيل الدفع.',ns3:'بعد الدفع نرسل لك التفعيل حسب تعليمات كل منتج.',
  search:'ابحث عن اشتراك…',noRes:'ما لقينا نتائج.',sort:'الترتيب',sortDef:'المقترح',sortLow:'السعر: من الأقل',sortHigh:'السعر: من الأعلى',sortName:'الاسم',
  products:'منتج',aed:'د.إ',month:'شهر',footerNote:'جميع الأسماء والعلامات التجارية ملك لأصحابها، وتُذكر هنا للتعريف بالخدمة فقط.',
  rights:'جميع الحقوق محفوظة',offline:'تعذّر الاتصال بقاعدة البيانات — تُعرض نسخة تجريبية.',notFound:'الصفحة غير موجودة',back:'رجوع',
  reviewNote:'نموذج مبدئي — يجب مراجعته من صاحب المتجر (ويُفضَّل من مستشار قانوني) قبل الاعتماد.',support:'الدعم',store:'المتجر',legal:'السياسات'},
 en:{home:'Home',all:'All products',cats:'Categories',how:'How to order',faq:'FAQ',terms:'Terms',refund:'Refund policy',cart:'Bag',
  heroEyebrow:'Digital subscriptions',heroCta:'Shop now',heroCta2:'How it works',from:'From',buy:'Buy',view:'Details',
  featured:'Most popular',featuredSub:'Picks from the store.',browse:'Shop by category',seeAll:'See all',
  f1:'Digital delivery',f1d:'Activation details are sent digitally once your order is confirmed.',f2:'Clear pricing',f2d:'Prices in AED, with the total shown before you order.',f3:'WhatsApp support',f3d:'Follow your order and reach us directly.',f4:'Your data, protected',f4d:'We only ask for what we need to deliver.',
  why:'Why order here?',steps:'Four steps. That’s it.',s1:'Pick a plan',s1d:'Choose the service and duration.',s2:'Add to bag',s2d:'Order several subscriptions at once.',s3:'Send the order',s3d:'Your order reaches us via WhatsApp with a reference number.',s4:'Get activated',s4d:'We send the details after payment is confirmed.',
  choosePlan:'Choose a plan',qty:'Quantity',addCart:'Add to Bag',added:'Added to your bag',desc:'Description',delivery:'Delivery',sample:'Sample data',
  sampleNote:'Sample product and price, shown only to preview the store. Edit or delete it in the admin panel.',soldout:'Sold out',
  sampleBar:'⚠︎ Preview mode: products and prices shown are examples, not real offers.',
  cartEmpty:'Your bag is empty.',continue:'Continue shopping',subtotal:'Subtotal',total:'Total',checkout:'Check out',remove:'Remove',
  yourInfo:'Your details',name:'Name',phone:'Mobile (WhatsApp)',email:'Email (optional)',notes:'Notes (optional)',payMethod:'Payment',
  payWa:'Order via WhatsApp',payWaD:'We send you payment details on WhatsApp.',payCard:'Card (Apple Pay / Visa)',payCardD:'Coming soon',
  placeOrder:'Send order via WhatsApp',agree:'By ordering you agree to the',and:'and',
  errName:'Enter your name',errPhone:'Enter a valid mobile number',errGeneric:'Couldn’t send the order. Please try again.',errStock:'An item is out of stock. Update your bag.',errUnavailable:'An item is no longer available.',
  orderDone:'Order received',orderNo:'Order number',openWa:'Open WhatsApp & send',waMissing:'The store’s WhatsApp number isn’t set yet. Keep your order number; the store will contact you.',
  nextSteps:'What happens next',ns1:'Tap the button and send the prepared WhatsApp message.',ns2:'We reply with payment details.',ns3:'After payment we send activation per the product’s instructions.',
  search:'Search subscriptions…',noRes:'No results.',sort:'Sort',sortDef:'Featured',sortLow:'Price: low to high',sortHigh:'Price: high to low',sortName:'Name',
  products:'products',aed:'AED',month:'mo',footerNote:'All product names and trademarks belong to their owners and are used only to identify the service.',
  rights:'All rights reserved',offline:'Database unreachable — showing a preview copy.',notFound:'Page not found',back:'Back',
  reviewNote:'Draft template — must be reviewed by the store owner (ideally a legal adviser) before use.',support:'Support',store:'Store',legal:'Policies'}
};
let lang = localStorage.getItem('ss_lang') || 'ar';
const t = k => (T[lang][k] ?? T.ar[k] ?? k);
const L = (o, f) => o ? (o[`${f}_${lang}`] || o[`${f}_ar`] || '') : '';
const money = n => {
  const v = Number(n); const s = v.toLocaleString(lang === 'ar' ? 'ar-AE' : 'en-AE', {minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2});
  return lang === 'ar' ? `${s} ${t('aed')}` : `${t('aed')} ${s}`;
};

/* ---------- data ---------- */
const S = { settings: null, cats: [], products: [], offline: false };
const api = (path, opts = {}) => fetch(`${C.supabaseUrl}/rest/v1/${path}`, { ...opts, headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json', ...(opts.headers || {}) } });
async function load() {
  try {
    const [s, c, p] = await Promise.all([
      api('settings?select=*&id=eq.1').then(r => r.ok ? r.json() : Promise.reject(r.status)),
      api('categories?select=*&active=eq.true&order=sort').then(r => r.ok ? r.json() : Promise.reject(r.status)),
      api('products?select=*,plans(*)&active=eq.true&order=sort').then(r => r.ok ? r.json() : Promise.reject(r.status))
    ]);
    S.settings = s[0] || {}; S.cats = c; S.products = p;
  } catch (e) {
    console.warn('DB unreachable, using bundled sample data', e);
    const d = await fetch('data/sample.json').then(r => r.json());
    S.settings = { store_name_ar: 'تزيد', store_name_en: 'Tazeed', show_sample_banner: true, whatsapp: '' };
    S.cats = d.categories; S.products = d.products; S.offline = true;
  }
  S.products.forEach(p => { p.plans = (p.plans || []).filter(x => x.active !== false).sort((a, b) => a.sort - b.sort); });
}
const catOf = id => S.cats.find(c => c.id === id);
const minPrice = p => p.plans.length ? Math.min(...p.plans.map(x => +x.price)) : 0;
const grad = p => `linear-gradient(145deg, ${p.color1}, ${p.color2})`;

/* ---------- cart ---------- */
let cart = JSON.parse(localStorage.getItem('ss_cart') || '[]');
const saveCart = () => { localStorage.setItem('ss_cart', JSON.stringify(cart)); updateBadge(true); };
function cartLines() {
  return cart.map(it => {
    const p = S.products.find(x => x.id === it.product_id); const pl = p?.plans.find(x => x.id === it.plan_id);
    return p && pl ? { ...it, p, pl, line: +pl.price * it.qty } : null;
  }).filter(Boolean);
}
function updateBadge(bump) {
  const n = cart.reduce((a, b) => a + b.qty, 0); const b = $('#cartCount');
  b.textContent = n; b.classList.toggle('on', n > 0);
  if (bump) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
}
function addToCart(product_id, plan_id, qty) {
  const ex = cart.find(x => x.plan_id === plan_id);
  if (ex) ex.qty = Math.min(10, ex.qty + qty); else cart.push({ product_id, plan_id, qty });
  saveCart();
}

/* ---------- UI helpers ---------- */
function toast(msg, ic = 'check') { const el = $('#toast'); el.innerHTML = icon(ic, 18) + `<span>${esc(msg)}</span>`; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2200); }
function reveal() {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  $$('.rv').forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 70}ms`; io.observe(el); });
}
function tile(p, big = false) {
  const soldout = p.plans.length && p.plans.every(x => x.stock === 0);
  return `<a class="tile rv ${big ? 'big' : ''}" href="#/p/${esc(p.slug)}" style="background:${p.image_url ? `linear-gradient(0deg,rgba(0,0,0,.55),rgba(0,0,0,.05)),url('${esc(p.image_url)}') center/cover` : grad(p)}">
    ${p.is_sample ? `<span class="tag sample">${t('sample')}</span>` : ''}${soldout ? `<span class="tag" style="top:44px">${t('soldout')}</span>` : ''}
    <div class="ti">${icon(p.icon, big ? 30 : 26)}</div>
    <h3>${esc(L(p, 'name'))}</h3><p>${esc(L(p, 'tagline'))}</p>
    <div class="row"><span class="from">${t('from')} <b>${money(minPrice(p))}</b></span><span class="pill">${t('buy')}</span></div></a>`;
}
const catChips = (active) => `<div class="cats">${S.cats.map(c => `<a class="cat ${active === c.id ? 'on' : ''}" href="#/c/${c.id}"><span class="ci" style="background:${c.color}">${icon(c.icon, 28)}</span>${esc(L(c, 'name'))}</a>`).join('')}</div>`;

/* ---------- pages ---------- */
function home() {
  const feat = S.products.filter(p => p.featured);
  const ringItems = S.products.slice(0, 12);
    const sn = L(S.settings, 'store_name'); const tl = L(S.settings, 'tagline') || t('heroEyebrow');
  const [h1a, ...h1b] = (tl || '').split('.').filter(Boolean);
  return `
  <section class="hero"><div class="wrap">
    <div class="eyebrow rv">${esc(sn)}</div>
    <h1 class="rv">${esc(h1a || tl)}.<br><span class="grad">${esc((h1b.join('.') || '').trim() || t('heroEyebrow'))}</span></h1>
    <p class="sub rv">${lang === 'ar' ? 'البث، الموسيقى، الألعاب، الذكاء الاصطناعي، التصميم والمزيد — بالدرهم الإماراتي.' : 'Streaming, music, gaming, AI, design and more — priced in AED.'}</p>
    <div class="ctas rv"><a class="btn" href="#/all">${t('heroCta')}</a><a class="btn ghost" href="#/how">${t('heroCta2')}</a></div>
  </div>
  <div class="stage" aria-hidden="true">${[ringItems, [...ringItems].reverse()].map((row, ri) => `<div class="mq ${ri ? 'rev' : ''}">${[...row, ...row].map(p => `<div class="t" dir="${lang === 'ar' ? 'rtl' : 'ltr'}" style="background:${grad(p)}">${icon(p.icon, 28)}<div><b>${esc(L(p, 'name'))}</b><small>${t('from')} ${money(minPrice(p))}</small></div></div>`).join('')}</div>`).join('')}<div class="glow"></div></div>
  <div class="wrap">
  </div></section>
  <section><div class="wrap"><div class="sec-h rv"><h2>${t('browse')}</h2><a class="link" href="#/all">${t('seeAll')} ${icon('chev', 16, 'flip')}</a></div>${catChips()}</div></section>
  <section style="padding-top:10px"><div class="wrap"><div class="sec-h rv"><div><h2>${t('featured')}</h2><p>${t('featuredSub')}</p></div></div>
    <div class="grid">${feat.map((p, i) => tile(p, i === 0)).join('')}</div></div></section>
  <section class="alt"><div class="wrap"><div class="sec-h rv"><h2>${t('why')}</h2></div><div class="feats">
    ${[['bolt', 'f1'], ['check', 'f2'], ['wa', 'f3'], ['lock', 'f4']].map(([i, k]) => `<div class="feat rv"><div class="fi">${icon(i, 22)}</div><h4>${t(k)}</h4><p>${t(k + 'd')}</p></div>`).join('')}
  </div></div></section>
  ${S.cats.map(c => { const ps = S.products.filter(p => p.category_id === c.id); return ps.length ? `<section style="padding-bottom:10px"><div class="wrap"><div class="sec-h rv"><h2>${esc(L(c, 'name'))}</h2><a class="link" href="#/c/${c.id}">${t('seeAll')} ${icon('chev', 16, 'flip')}</a></div><div class="grid">${ps.slice(0, 4).map(p => tile(p)).join('')}</div></div></section>` : ''; }).join('')}
  <section><div class="wrap"><div class="sec-h rv"><h2>${t('steps')}</h2></div><div class="steps">${['s1', 's2', 's3', 's4'].map(k => `<div class="step rv"><h4>${t(k)}</h4><p style="color:var(--muted)">${t(k + 'd')}</p></div>`).join('')}</div></div></section>`;
}

function listing(catId, q = '') {
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  const sort = params.get('sort') || 'def';
  let ps = S.products.filter(p => !catId || p.category_id === catId);
  if (q) { const qq = q.toLowerCase(); ps = ps.filter(p => [p.name_ar, p.name_en, p.tagline_ar, p.tagline_en, p.slug, L(catOf(p.category_id), 'name')].join(' ').toLowerCase().includes(qq)); }
  if (sort === 'low') ps.sort((a, b) => minPrice(a) - minPrice(b));
  if (sort === 'high') ps.sort((a, b) => minPrice(b) - minPrice(a));
  if (sort === 'name') ps.sort((a, b) => L(a, 'name').localeCompare(L(b, 'name'), lang));
  const c = catOf(catId);
  return `<div class="wrap"><div class="page-h"><h1>${esc(c ? L(c, 'name') : q ? `“${q}”` : t('all'))}</h1><p style="color:var(--muted)">${ps.length} ${t('products')}</p></div>
   ${catChips(catId)}
   <div class="filters"><a class="chip ${!catId ? 'on' : ''}" href="#/all">${t('all')}</a>
   <select class="sel" id="sortSel" aria-label="${t('sort')}">${[['def', 'sortDef'], ['low', 'sortLow'], ['high', 'sortHigh'], ['name', 'sortName']].map(([v, k]) => `<option value="${v}" ${sort === v ? 'selected' : ''}>${t(k)}</option>`).join('')}</select></div>
   ${ps.length ? `<div class="grid" style="padding-bottom:40px">${ps.map(p => tile(p)).join('')}</div>` : `<div class="empty">${icon('search', 40)}<p>${t('noRes')}</p></div>`}</div>`;
}

function product(slug) {
  const p = S.products.find(x => x.slug === slug); if (!p) return notFound();
  const c = catOf(p.category_id);
  const firstAvail = p.plans.find(x => x.stock !== 0) || p.plans[0];
  return `<div class="wrap"><div class="pp">
    <div class="visual" style="background:${grad(p)}">${p.image_url ? `<img src="${esc(p.image_url)}" alt="">` : icon(p.icon, 200, 'big-i')}</div>
    <div>
      <div class="crumbs"><a href="#/">${t('home')}</a>›${c ? `<a href="#/c/${c.id}">${esc(L(c, 'name'))}</a>›` : ''}<span>${esc(L(p, 'name'))}</span></div>
      <h1>${esc(L(p, 'name'))}</h1><p class="tl">${esc(L(p, 'tagline'))}</p>
      ${p.is_sample ? `<div class="review">${t('sampleNote')}</div>` : ''}
      <h3 style="font-size:17px">${t('choosePlan')}</h3>
      <div class="plans" id="plans">${p.plans.map(pl => `<button class="plan ${pl.id === firstAvail?.id ? 'on' : ''}" data-id="${pl.id}" ${pl.stock === 0 ? 'disabled' : ''}>
        <span class="pl"><b>${esc(L(pl, 'label'))}</b>${pl.stock === 0 ? `<small>${t('soldout')}</small>` : pl.months > 1 ? `<small>${money(pl.price / pl.months)} / ${t('month')}</small>` : ''}</span>
        <span class="pr"><b>${money(pl.price)}</b>${pl.compare_price && +pl.compare_price > +pl.price ? `<s>${money(pl.compare_price)}</s>` : ''}</span></button>`).join('')}</div>
      <div class="price-big" id="priceBig"></div>
      <div class="buy-row"><div class="qty" aria-label="${t('qty')}"><button id="qm">${icon('minus', 18)}</button><span id="qv">1</span><button id="qp">${icon('plus', 18)}</button></div>
        <button class="btn" id="addBtn">${icon('bag', 20)} ${t('addCart')}</button></div>
      <div class="info">
        <details open><summary>${t('desc')} ${icon('chev', 18)}</summary><div class="dc">${esc(L(p, 'description'))}</div></details>
        <details><summary>${t('delivery')} ${icon('chev', 18)}</summary><div class="dc">${esc(L(p, 'delivery'))}</div></details>
      </div>
      <p class="note">${t('footerNote')}</p>
    </div></div></div>`;
}
function bindProduct(slug) {
  const p = S.products.find(x => x.slug === slug); if (!p) return;
  let sel = (p.plans.find(x => x.stock !== 0) || p.plans[0])?.id, q = 1;
  const upd = () => { const pl = p.plans.find(x => x.id === sel); const tot = pl ? money(pl.price * q) : '—';
    $('#priceBig').textContent = tot; $('#qv').textContent = q; $('#addBtn').disabled = !pl || pl.stock === 0;
    $('#mbar').innerHTML = `<div style="flex:1"><small style="color:var(--muted)">${esc(L(p, 'name'))} · ${esc(L(pl, 'label'))}</small><br><b>${tot}</b></div><button class="btn" id="addBtn2" ${!pl || pl.stock === 0 ? 'disabled' : ''}>${t('addCart')}</button>`;
    $('#addBtn2').onclick = add; };
  const add = (e) => { addToCart(p.id, sel, q); toast(t('added')); fly(e?.currentTarget || $('#addBtn'), grad(p)); };
  $('#plans').onclick = e => { const b = e.target.closest('.plan'); if (!b || b.disabled) return; sel = b.dataset.id; $$('.plan').forEach(x => x.classList.toggle('on', x === b)); upd(); };
  $('#qm').onclick = () => { q = Math.max(1, q - 1); upd(); };
  $('#qp').onclick = () => { q = Math.min(10, q + 1); upd(); };
  $('#addBtn').onclick = add;
  upd();
  const io = new IntersectionObserver(([e]) => { const on = !e.isIntersecting && e.boundingClientRect.top < 0; $('#mbar').classList.toggle('on', on); document.body.classList.toggle('mbar-on', on); });
  io.observe($('#addBtn'));
}
function fly(from, bg) {
  const a = from.getBoundingClientRect(), b = $('#cartBtn').getBoundingClientRect();
  const d = document.createElement('div'); d.className = 'fly'; d.style.background = bg;
  d.style.left = a.left + a.width / 2 - 22 + 'px'; d.style.top = a.top + 'px'; document.body.appendChild(d);
  requestAnimationFrame(() => { d.style.left = b.left + 'px'; d.style.top = b.top + 'px'; d.style.transform = 'scale(.3)'; d.style.opacity = '.3'; });
  setTimeout(() => d.remove(), 750);
}

function cartPage() {
  const lines = cartLines();
  if (!lines.length) return `<div class="wrap"><div class="empty" style="padding:90px 0">${icon('bag', 56)}<h2 style="color:var(--text);margin:10px 0">${t('cartEmpty')}</h2><a class="btn" href="#/all" style="margin-top:12px">${t('continue')}</a></div></div>`;
  const sub = lines.reduce((a, b) => a + b.line, 0);
  return `<div class="wrap"><div class="page-h"><h1>${t('cart')}</h1></div><div class="cart-layout"><div>
   ${lines.map(l => `<div class="ci-row"><div class="th" style="background:${grad(l.p)}">${icon(l.p.icon, 26)}</div>
     <div class="nm"><b>${esc(L(l.p, 'name'))}</b><small>${esc(L(l.pl, 'label'))} · ${money(l.pl.price)}</small>
       <div style="display:flex;gap:12px;align-items:center;margin-top:8px"><div class="qty" style="height:36px"><button data-dec="${l.plan_id}" style="height:34px;width:36px">${icon('minus', 16)}</button><span>${l.qty}</span><button data-inc="${l.plan_id}" style="height:34px;width:36px">${icon('plus', 16)}</button></div>
       <button class="rm" data-rm="${l.plan_id}">${t('remove')}</button></div></div>
     <b>${money(l.line)}</b></div>`).join('')}
   </div><aside class="summary"><div class="ln"><span>${t('subtotal')}</span><span>${money(sub)}</span></div>
   <div class="tot"><span>${t('total')}</span><span>${money(sub)}</span></div><a class="btn block" href="#/checkout">${t('checkout')}</a>
   <a class="link" href="#/all" style="display:block;text-align:center;margin-top:14px">${t('continue')}</a></aside></div></div>`;
}
function bindCart() {
  app.onclick = e => {
    const b = e.target.closest('[data-inc],[data-dec],[data-rm]'); if (!b) return;
    const id = b.dataset.inc || b.dataset.dec || b.dataset.rm; const it = cart.find(x => x.plan_id === id); if (!it) return;
    if (b.dataset.inc) it.qty = Math.min(10, it.qty + 1);
    if (b.dataset.dec) it.qty = Math.max(1, it.qty - 1);
    if (b.dataset.rm) cart = cart.filter(x => x !== it);
    saveCart(); render();
  };
}

function checkoutPage() {
  const lines = cartLines(); if (!lines.length) { location.hash = '#/cart'; return ''; }
  const sub = lines.reduce((a, b) => a + b.line, 0); const saved = JSON.parse(localStorage.getItem('ss_customer') || '{}');
  const cardOn = C.payments.stripe.enabled || C.payments.tap.enabled;
  return `<div class="wrap"><div class="page-h"><h1>${t('checkout')}</h1></div><div class="cart-layout"><form id="coForm" novalidate>
    <h3>${t('yourInfo')}</h3>
    <label class="lb" for="fn">${t('name')}</label><input class="field" id="fn" autocomplete="name" value="${esc(saved.name || '')}" required>
    <label class="lb" for="fp">${t('phone')}</label><input class="field" id="fp" type="tel" inputmode="tel" dir="ltr" placeholder="+971 5X XXX XXXX" autocomplete="tel" value="${esc(saved.phone || '')}" required>
    <label class="lb" for="fe">${t('email')}</label><input class="field" id="fe" type="email" dir="ltr" autocomplete="email" value="${esc(saved.email || '')}">
    <label class="lb" for="fo">${t('notes')}</label><textarea class="field" id="fo" maxlength="500"></textarea>
    <h3 style="margin-top:24px">${t('payMethod')}</h3>
    <div class="pay-opts"><button type="button" class="pay-opt on">${icon('wa', 24)}<span><b>${t('payWa')}</b><small>${t('payWaD')}</small></span></button>
      <button type="button" class="pay-opt" ${cardOn ? '' : 'disabled'}>${icon('lock', 24)}<span><b>${t('payCard')}</b><small>${t('payCardD')}</small></span></button></div>
    <p id="coErr" style="color:var(--danger);min-height:22px"></p>
  </form><aside class="summary">
    ${lines.map(l => `<div class="ln"><span>${esc(L(l.p, 'name'))} · ${esc(L(l.pl, 'label'))} ×${l.qty}</span><span>${money(l.line)}</span></div>`).join('')}
    <div class="tot"><span>${t('total')}</span><span>${money(sub)}</span></div>
    <button class="btn wa block" id="placeBtn" form="coForm" type="submit">${icon('wa', 20)} ${t('placeOrder')}</button>
    <p style="font-size:12px;color:var(--muted);margin-top:12px">${t('agree')} <a class="link" href="#/terms">${t('terms')}</a> ${t('and')} <a class="link" href="#/refund">${t('refund')}</a>.</p>
  </aside></div></div>`;
}
function waText(o, cust) {
  const sn = L(S.settings, 'store_name');
  const items = o.items.map(i => `• ${lang === 'ar' ? i.name_ar : i.name_en} — ${lang === 'ar' ? i.plan_ar : i.plan_en} ×${i.qty} = ${money(i.price * i.qty)}`).join('\n');
  return lang === 'ar'
    ? `مرحباً ${sn}،\nأبغى أطلب:\n${items}\n\nالإجمالي: ${money(o.total)}\nرقم الطلب: #${o.order_no}\nالاسم: ${cust.name}\nالجوال: ${cust.phone}`
    : `Hello ${sn},\nI'd like to order:\n${items}\n\nTotal: ${money(o.total)}\nOrder #${o.order_no}\nName: ${cust.name}\nMobile: ${cust.phone}`;
}
const waLink = (num, text) => `https://wa.me/${String(num).replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
function bindCheckout() {
  const f = $('#coForm'); if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault(); const err = $('#coErr'); err.textContent = '';
    const cust = { name: $('#fn').value.trim(), phone: $('#fp').value.trim().replace(/[^\d+ ]/g, ''), email: $('#fe').value.trim(), notes: $('#fo').value.trim() };
    if (cust.name.length < 2) { err.textContent = t('errName'); $('#fn').focus(); return; }
    if (!/^[+0-9 ]{7,20}$/.test(cust.phone)) { err.textContent = t('errPhone'); $('#fp').focus(); return; }
    localStorage.setItem('ss_customer', JSON.stringify({ name: cust.name, phone: cust.phone, email: cust.email }));
    const btn = $('#placeBtn'); btn.disabled = true;
    try {
      if (S.offline) throw new Error('offline');
      const r = await api('rpc/place_order', { method: 'POST', body: JSON.stringify({ p_items: cart.map(x => ({ plan_id: x.plan_id, qty: x.qty })), p_name: cust.name, p_phone: cust.phone, p_email: cust.email || null, p_notes: cust.notes || null, p_lang: lang }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || 'err');
      sessionStorage.setItem('ss_last_order', JSON.stringify({ ...d, cust }));
      cart = []; saveCart(); location.hash = `#/order/${d.order_no}`;
    } catch (x) {
      err.textContent = x.message === 'out_of_stock' ? t('errStock') : x.message === 'item_unavailable' ? t('errUnavailable') : t('errGeneric');
      btn.disabled = false;
    }
  };
}
function orderPage(no) {
  const o = JSON.parse(sessionStorage.getItem('ss_last_order') || 'null');
  if (!o || String(o.order_no) !== String(no)) return `<div class="wrap done"><h1>${t('orderNo')} #${esc(no)}</h1><p class="ono">${t('waMissing')}</p></div>`;
  const wa = S.settings.whatsapp;
  return `<div class="wrap done"><div class="okc">${icon('check', 44)}</div><h1>${t('orderDone')}</h1><p class="ono">${t('orderNo')}: <b style="color:var(--text)">#${o.order_no}</b> · ${money(o.total)}</p>
   ${wa ? `<a class="btn wa" style="height:54px;font-size:18px;padding:0 30px" target="_blank" rel="noopener" href="${waLink(wa, waText(o, o.cust))}">${icon('wa', 22)} ${t('openWa')}</a>` : `<div class="review">${t('waMissing')}</div>`}
   <div class="card"><h3 style="margin-bottom:8px">${t('nextSteps')}</h3><ol style="padding-inline-start:20px;color:var(--muted)"><li>${t('ns1')}</li><li>${t('ns2')}</li><li>${t('ns3')}</li></ol></div>
   <a class="link" href="#/">${t('continue')}</a></div>`;
}

/* ---------- static pages (templates to be reviewed) ---------- */
const PAGES = {
 how: { ar: `<h2>١. اختر الاشتراك</h2><p>تصفّح الأقسام أو استخدم البحث، ثم اختر المدة المناسبة.</p><h2>٢. السلة وإتمام الطلب</h2><p>أضف المنتجات للسلة، واكتب اسمك ورقم جوالك.</p><h2>٣. أرسل الطلب عبر واتساب</h2><p>يُنشأ لطلبك رقم مرجعي، وتُفتح رسالة جاهزة على واتساب ترسلها للمتجر.</p><h2>٤. الدفع والتسليم</h2><p>يرد عليك المتجر بطريقة الدفع. بعد تأكيد الدفع تصلك تفاصيل التفعيل حسب تعليمات التسليم المكتوبة في صفحة كل منتج.</p>`,
       en: `<h2>1. Pick a subscription</h2><p>Browse categories or search, then choose a plan.</p><h2>2. Bag & checkout</h2><p>Add items, then enter your name and mobile.</p><h2>3. Send via WhatsApp</h2><p>Your order gets a reference number and a ready WhatsApp message opens for you to send.</p><h2>4. Pay & receive</h2><p>The store replies with payment details. Once paid, you receive activation details per the product's delivery instructions.</p>` },
 faq: { ar: `<h2>كم يستغرق التسليم؟</h2><p>[يحدده صاحب المتجر] — مثال: خلال ساعات العمل بعد تأكيد الدفع.</p><h2>ما طرق الدفع المتاحة؟</h2><p>[يحدده صاحب المتجر] — حالياً يتم الاتفاق على الدفع عبر واتساب. الدفع بالبطاقة قريباً.</p><h2>هل الاشتراك يعمل في الإمارات؟</h2><p>[اكتب لكل منتج المنطقة المدعومة في وصفه.]</p><h2>ماذا لو واجهتني مشكلة في التفعيل؟</h2><p>تواصل معنا على واتساب برقم طلبك وسنساعدك.</p><h2>هل أستطيع استرجاع المبلغ؟</h2><p>راجع <a class="link" href="#/refund">سياسة الاسترجاع</a>.</p>`,
       en: `<h2>How long does delivery take?</h2><p>[Set by the store owner] — e.g. within business hours after payment is confirmed.</p><h2>How can I pay?</h2><p>[Set by the store owner] — currently arranged via WhatsApp. Card payments coming soon.</p><h2>Does it work in the UAE?</h2><p>[State the supported region in each product description.]</p><h2>Activation problem?</h2><p>Message us on WhatsApp with your order number.</p><h2>Can I get a refund?</h2><p>See the <a class="link" href="#/refund">refund policy</a>.</p>` },
 terms: { ar: `<h2>١. التعريف</h2><p>[اسم المتجر / الجهة المالكة، ورقم الرخصة التجارية إن وجد، وبيانات التواصل.]</p><h2>٢. المنتجات</h2><p>يبيع المتجر اشتراكات وبطاقات رقمية. يتعهد المتجر ببيع المنتجات التي يملك حق إعادة بيعها فقط. أسماء الخدمات والعلامات التجارية ملك لأصحابها.</p><h2>٣. الأسعار</h2><p>الأسعار بالدرهم الإماراتي، وقد تتغير قبل تأكيد الطلب. [حدد هل الأسعار شاملة ضريبة القيمة المضافة.]</p><h2>٤. الطلب والدفع</h2><p>لا يُعتبر الطلب مؤكداً إلا بعد استلام الدفع وتأكيده من المتجر.</p><h2>٥. التسليم</h2><p>يتم التسليم رقمياً حسب تعليمات كل منتج.</p><h2>٦. الاستخدام</h2><p>يلتزم العميل بشروط استخدام مزود الخدمة الأصلي.</p><h2>٧. القانون المطبق</h2><p>[يحدد بعد المراجعة القانونية.]</p>`,
       en: `<h2>1. Who we are</h2><p>[Store / owner name, trade licence number if any, contact details.]</p><h2>2. Products</h2><p>The store sells digital subscriptions and cards, and undertakes to sell only products it is authorised to resell. Service names and trademarks belong to their owners.</p><h2>3. Prices</h2><p>Prices are in AED and may change before an order is confirmed. [State whether VAT is included.]</p><h2>4. Orders & payment</h2><p>An order is confirmed only once payment is received and confirmed by the store.</p><h2>5. Delivery</h2><p>Delivery is digital, per each product's instructions.</p><h2>6. Use</h2><p>Customers must follow the original provider's terms of use.</p><h2>7. Governing law</h2><p>[To be set after legal review.]</p>` },
 refund: { ar: `<h2>قبل التسليم</h2><p>[مثال: يمكن إلغاء الطلب واسترداد المبلغ كاملاً قبل إرسال تفاصيل التفعيل.]</p><h2>بعد التسليم</h2><p>[مثال: لا يمكن استرجاع المنتجات الرقمية بعد إرسال الكود أو التفعيل، إلا إذا كان الكود لا يعمل.]</p><h2>كود لا يعمل</h2><p>[مثال: تواصل معنا خلال 24 ساعة برقم الطلب ولقطة شاشة، وسنستبدله أو نرد المبلغ.]</p><h2>طريقة الاسترداد</h2><p>[حدد الطريقة والمدة.]</p>`,
       en: `<h2>Before delivery</h2><p>[e.g. Orders can be cancelled for a full refund before activation details are sent.]</p><h2>After delivery</h2><p>[e.g. Digital products can't be returned once the code/activation is sent, unless it doesn't work.]</p><h2>Code not working</h2><p>[e.g. Contact us within 24 hours with your order number and a screenshot; we will replace it or refund.]</p><h2>Refund method</h2><p>[Set method and timeframe.]</p>` }
};
function staticPage(k) {
  const needsReview = k !== 'how';
  return `<div class="wrap"><div class="page-h"><h1>${t(k)}</h1></div><div class="prose">${needsReview ? `<div class="review">${t('reviewNote')}</div>` : ''}${PAGES[k][lang]}</div></div>`;
}
const notFound = () => `<div class="wrap empty" style="padding:100px 0"><h1 style="color:var(--text)">${t('notFound')}</h1><a class="btn" href="#/" style="margin-top:16px">${t('home')}</a></div>`;

/* ---------- chrome ---------- */
function chrome() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  const sn = L(S.settings, 'store_name'); document.title = sn;
  const isTz = /^tazeed$/i.test(S.settings.store_name_en || '');
  $('#brandName').innerHTML = isTz ? window.BRAND.wordmark : esc(sn);
  $('#langBtn').textContent = lang === 'ar' ? 'EN' : 'ع';
  $('#themeBtn').innerHTML = icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon', 20);
  $('#searchBtn').innerHTML = icon('search', 20); $('#menuBtn').innerHTML = icon('menu', 22);
  $('#cartBtn').insertAdjacentHTML('afterbegin', $('#cartBtn svg') ? '' : icon('bag', 22));
  $('#drawerX').innerHTML = icon('close', 22); $('#searchX').innerHTML = icon('close', 22);
  const links = [['#/all', t('all')], ...S.cats.slice(0, 5).map(c => [`#/c/${c.id}`, L(c, 'name')]), ['#/how', t('how')]];
  $('#navLinks').innerHTML = links.map(([h, l]) => `<a href="${h}">${esc(l)}</a>`).join('');
  $('#drawerLinks').innerHTML = [['#/', t('home')], ['#/all', t('all')], ...S.cats.map(c => [`#/c/${c.id}`, L(c, 'name')]), ['#/how', t('how')], ['#/faq', t('faq')]].map(([h, l], i) => `<a href="${h}" style="transition-delay:${i * 30}ms">${esc(l)}</a>`).join('');
  $('#searchIn').placeholder = t('search');
  const sb = $('#sampleBar'); const hasSample = S.products.some(p => p.is_sample);
  sb.hidden = !(S.settings.show_sample_banner && hasSample) && !S.offline; sb.textContent = S.offline ? t('offline') : t('sampleBar');
  const an = L(S.settings, 'announcement'); $('#announce').hidden = !an; $('#announce').textContent = an;
  $('#footer').innerHTML = `<div class="cols"><div><h5>${t('store')}</h5><a href="#/all">${t('all')}</a>${S.cats.slice(0, 4).map(c => `<a href="#/c/${c.id}">${esc(L(c, 'name'))}</a>`).join('')}</div>
   <div><h5>${t('support')}</h5><a href="#/how">${t('how')}</a><a href="#/faq">${t('faq')}</a>${S.settings.whatsapp ? `<a href="${waLink(S.settings.whatsapp, '')}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div>
   <div><h5>${t('legal')}</h5><a href="#/terms">${t('terms')}</a><a href="#/refund">${t('refund')}</a></div></div>
   <div class="legal">${/^tazeed$/i.test(S.settings.store_name_en || '') ? `<div class="foot-logo">${window.BRAND.lockup}</div>` : ''}<p>${t('footerNote')}</p><p style="margin-top:6px">© ${new Date().getFullYear()} ${esc(sn)}. ${t('rights')}.</p></div>`;
  updateBadge(false);
}
function setupGlobal() {
  $('#langBtn').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; localStorage.setItem('ss_lang', lang); chrome(); render(); window.dispatchEvent(new Event('store:lang')); };
  $('#themeBtn').onclick = () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('ss_theme', d.dataset.theme); $('#themeBtn').innerHTML = icon(d.dataset.theme === 'dark' ? 'sun' : 'moon', 20); };
  const dr = $('#drawer'); $('#menuBtn').onclick = () => dr.classList.add('open'); $('#drawerX').onclick = () => dr.classList.remove('open'); dr.onclick = e => { if (e.target.tagName === 'A') dr.classList.remove('open'); };
  const ov = $('#searchOv'), si = $('#searchIn');
  $('#searchBtn').onclick = () => { ov.classList.add('open'); si.value = ''; $('#searchRes').innerHTML = ''; setTimeout(() => si.focus(), 50); };
  $('#searchX').onclick = () => ov.classList.remove('open');
  si.oninput = () => { const q = si.value.trim().toLowerCase(); if (!q) { $('#searchRes').innerHTML = ''; return; }
    const r = S.products.filter(p => [p.name_ar, p.name_en, p.tagline_ar, p.tagline_en, p.slug].join(' ').toLowerCase().includes(q)).slice(0, 8);
    $('#searchRes').innerHTML = r.length ? r.map(p => `<a href="#/p/${p.slug}"><span class="th" style="width:40px;height:40px;border-radius:12px;display:grid;place-items:center;color:#fff;background:${grad(p)}">${icon(p.icon, 20)}</span><span style="flex:1"><b>${esc(L(p, 'name'))}</b><br><small style="color:var(--muted)">${t('from')} ${money(minPrice(p))}</small></span></a>`).join('') : `<p style="padding:16px 0;color:var(--muted)">${t('noRes')}</p>`; };
  si.onkeydown = e => { if (e.key === 'Enter' && si.value.trim()) { location.hash = `#/search?q=${encodeURIComponent(si.value.trim())}`; } };
  $('#searchRes').onclick = e => { if (e.target.closest('a')) ov.classList.remove('open'); };
  addEventListener('keydown', e => { if (e.key === 'Escape') { ov.classList.remove('open'); dr.classList.remove('open'); } });
  addEventListener('hashchange', () => { ov.classList.remove('open'); render(); });
}
function render() {
  const h = location.hash.replace(/^#/, '') || '/'; const [path, qs] = h.split('?'); const parts = path.split('/').filter(Boolean);
  const params = new URLSearchParams(qs || '');
  app.onclick = null; $('#mbar').classList.remove('on'); document.body.classList.remove('mbar-on'); $('#mbar').innerHTML = '';
  let html, bind;
  switch (parts[0]) {
    case undefined: html = home(); break;
    case 'all': html = listing(null); break;
    case 'c': html = listing(parts[1]); break;
    case 'search': html = listing(null, params.get('q') || ''); break;
    case 'p': html = product(parts[1]); bind = () => bindProduct(parts[1]); break;
    case 'cart': html = cartPage(); bind = bindCart; break;
    case 'checkout': html = checkoutPage(); bind = bindCheckout; break;
    case 'order': html = orderPage(parts[1]); break;
    case 'how': case 'faq': case 'terms': case 'refund': html = staticPage(parts[0]); break;
    default: html = notFound();
  }
  app.innerHTML = html; app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter');
  window.scrollTo(0, 0); bind && bind(); reveal();
  const hero = $('.hero .wrap'); window.onscroll = hero ? () => { const y = Math.min(1, scrollY / 500); hero.style.transform = `scale(${1 - y * .08}) translateY(${y * 40}px)`; hero.style.opacity = 1 - y * .7; } : null;
  const ss = $('#sortSel'); if (ss) ss.onchange = () => { const base = location.hash.split('?')[0]; const p = new URLSearchParams(location.hash.split('?')[1] || ''); p.set('sort', ss.value); location.hash = `${base}?${p}`; };
}
(async () => {
  app.innerHTML = `<div class="wrap" style="padding:40px 0"><div class="grid">${'<div class="skel"></div>'.repeat(4)}</div></div>`;
  await load(); setupGlobal(); chrome(); render();
  window.STORE = { get lang() { return lang; }, settings: S.settings, products: S.products };
  window.dispatchEvent(new Event('store:ready'));
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
})();
