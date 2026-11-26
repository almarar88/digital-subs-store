/* Admin panel — Supabase Auth + RLS (only users listed in public.admins can write) */
(() => {
const C = window.STORE_CONFIG;
const sb = supabase.createClient(C.supabaseUrl, C.supabaseKey);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const adm = $('#adm'); const money = n => `${Number(n).toLocaleString('en-AE', {maximumFractionDigits: 2})} د.إ`;
const STATUS = { pending: 'جديد', confirmed: 'مؤكد', paid: 'مدفوع', delivered: 'تم التسليم', cancelled: 'ملغي', refunded: 'مسترجع' };
const ICONS_LIST = ['play', 'music', 'game', 'spark', 'brush', 'chat', 'doc', 'shield', 'tv', 'bolt', 'globe', 'lock', 'bag'];
let tab = location.hash === '#complaints' ? 'complaints' : 'orders', D = { orders: [], products: [], cats: [], settings: {}, complaints: [] };
const CSTATUS = { new: 'جديدة', in_progress: 'قيد المعالجة', resolved: 'تم الحل' };
$('#logoI').innerHTML = window.BRAND.wordmark;
function toast(m, ic = 'check') { const el = $('#toast'); el.innerHTML = icon(ic, 18) + `<span>${esc(m)}</span>`; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2400); }
const fail = e => { console.error(e); toast('خطأ: ' + (e.message || e), 'close'); };
const modal = $('#modal'); const openSheet = h => { $('#sheet').innerHTML = h; modal.classList.add('open'); }; const closeSheet = () => modal.classList.remove('open');
modal.onclick = e => { if (e.target === modal) closeSheet(); };

/* ---- auth ---- */
async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return loginView();
  const { data: isAdmin, error } = await sb.rpc('is_admin');
  if (error || !isAdmin) { await sb.auth.signOut(); return loginView('هذا الحساب ليس لديه صلاحية الإدارة.'); }
  $('#logout').hidden = false; $('#logout').onclick = async () => { await sb.auth.signOut(); location.reload(); };
  await loadAll(); draw();
}
function loginView(msg = '') {
  adm.innerHTML = `<form class="login" id="lf"><h1>تسجيل الدخول</h1><p class="help">لوحة تحكم المتجر — للمسؤول فقط.</p>
   <label class="lb" for="le">البريد الإلكتروني</label><input class="field" id="le" type="email" dir="ltr" autocomplete="username" required>
   <label class="lb" for="lp">كلمة المرور</label><input class="field" id="lp" type="password" dir="ltr" autocomplete="current-password" required>
   <p id="lerr" style="color:var(--danger);min-height:22px;margin-top:8px">${esc(msg)}</p><button class="btn block" id="lbtn">دخول</button></form>`;
  $('#lf').onsubmit = async e => { e.preventDefault(); $('#lbtn').disabled = true;
    const { error } = await sb.auth.signInWithPassword({ email: $('#le').value.trim(), password: $('#lp').value });
    if (error) { $('#lerr').textContent = 'بيانات الدخول غير صحيحة.'; $('#lbtn').disabled = false; return; } boot(); };
}
async function loadAll() {
  const [o, p, c, s, q] = await Promise.all([
    sb.from('orders').select('*').order('created_at', { ascending: false }).limit(300),
    sb.from('products').select('*,plans(*)').order('sort'),
    sb.from('categories').select('*').order('sort'),
    sb.from('settings').select('*').eq('id', 1).single(),
    sb.from('complaints').select('*').order('created_at', { ascending: false }).limit(300)]);
  for (const r of [o, p, c, s, q]) if (r.error) throw r.error;
  D.orders = o.data; D.products = p.data; D.cats = c.data; D.settings = s.data; D.complaints = q.data;
  D.products.forEach(x => x.plans.sort((a, b) => a.sort - b.sort));
}
const reload = async () => { await loadAll(); draw(); };

/* ---- layout ---- */
function draw() {
  const nNew = D.complaints.filter(c => c.status === 'new').length;
  const tabs = [['orders', 'الطلبات'], ['complaints', 'الشكاوى' + (nNew ? ` <span class="nb">${nNew}</span>` : '')], ['products', 'المنتجات'], ['cats', 'الأقسام'], ['settings', 'الإعدادات']];
  adm.innerHTML = `<div class="tabs">${tabs.map(([k, l]) => `<button class="chip ${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div><div id="pane"></div>`;
  $$('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; history.replaceState(null, '', tab === 'complaints' ? '#complaints' : '#'); draw(); });
  document.title = (nNew ? `(${nNew}) ` : '') + 'لوحة التحكم — تزيد';
  ({ orders, complaints, products, cats, settings })[tab]();
}

/* ---- orders ---- */
function orders() {
  const by = s => D.orders.filter(o => o.status === s).length;
  const revenue = D.orders.filter(o => ['paid', 'delivered'].includes(o.status)).reduce((a, b) => a + +b.total, 0);
  $('#pane').innerHTML = `<div class="stats"><div class="stat"><small>طلبات جديدة</small><b>${by('pending')}</b></div><div class="stat"><small>مدفوعة / مسلّمة</small><b>${by('paid') + by('delivered')}</b></div><div class="stat"><small>المبيعات المؤكدة</small><b>${money(revenue)}</b></div><div class="stat"><small>كل الطلبات</small><b>${D.orders.length}</b></div></div>
   <div class="filters"><select class="sel" id="of"><option value="">كل الحالات</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><button class="chip" id="oref">تحديث</button></div>
   <div class="list" id="olist"></div>`;
  const paint = () => { const f = $('#of').value; const os = D.orders.filter(o => !f || o.status === f);
    $('#olist').innerHTML = os.length ? os.map(o => `<button class="item" data-o="${o.id}" style="text-align:start;width:100%"><div class="bd"><b>#${o.order_no} · ${esc(o.customer_name)}</b><small dir="ltr">${esc(o.phone)}</small> <small>· ${new Date(o.created_at).toLocaleString('ar-AE', { timeZone: 'Asia/Dubai' })}</small></div><b>${money(o.total)}</b><span class="st ${o.status}">${STATUS[o.status]}</span></button>`).join('') : `<div class="empty">لا توجد طلبات بعد.</div>`;
    $$('[data-o]').forEach(b => b.onclick = () => orderSheet(D.orders.find(o => o.id === b.dataset.o))); };
  $('#of').onchange = paint; $('#oref').onclick = () => reload().then(() => toast('تم التحديث')).catch(fail); paint();
}
function orderSheet(o) {
  const wa = `https://wa.me/${o.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`مرحباً ${o.customer_name}، بخصوص طلبك رقم #${o.order_no}`)}`;
  openSheet(`<h2>طلب #${o.order_no}<button class="nbtn" id="cx">${icon('close', 20)}</button></h2>
   <p><b>${esc(o.customer_name)}</b> · <span dir="ltr">${esc(o.phone)}</span>${o.email ? ` · <span dir="ltr">${esc(o.email)}</span>` : ''}</p>
   <div class="ord-items">${o.items.map(i => `• ${esc(i.name_ar)} — ${esc(i.plan_ar)} ×${i.qty} = ${money(i.price * i.qty)}`).join('<br>')}</div>
   <p><b>الإجمالي: ${money(o.total)}</b> · الدفع: ${o.payment_method === 'whatsapp' ? 'واتساب' : esc(o.payment_method)}</p>
   ${o.notes ? `<p class="note">ملاحظات العميل: ${esc(o.notes)}</p>` : ''}
   <label class="lb">الحالة</label><select class="field" id="ost">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
   <label class="lb">ملاحظة داخلية</label><textarea class="field" id="onote">${esc(o.admin_note || '')}</textarea>
   <div class="actions"><button class="btn" id="osave">حفظ</button><a class="btn wa" target="_blank" rel="noopener" href="${wa}">${icon('wa', 18)} راسل العميل</a></div>`);
  $('#cx').onclick = closeSheet;
  $('#osave').onclick = async () => { const st = $('#ost').value;
    const { error } = await sb.from('orders').update({ status: st, admin_note: $('#onote').value, payment_status: ['paid', 'delivered'].includes(st) ? 'paid' : st === 'refunded' ? 'refunded' : o.payment_status }).eq('id', o.id);
    if (error) return fail(error); closeSheet(); toast('تم الحفظ'); reload(); };
}

/* ---- complaints ---- */
function complaints() {
  const by = s => D.complaints.filter(c => c.status === s).length;
  $('#pane').innerHTML = `<div class="stats"><div class="stat"><small>جديدة</small><b>${by('new')}</b></div><div class="stat"><small>قيد المعالجة</small><b>${by('in_progress')}</b></div><div class="stat"><small>تم الحل</small><b>${by('resolved')}</b></div><div class="stat"><small>الكل</small><b>${D.complaints.length}</b></div></div>
   <div class="filters"><select class="sel" id="cf2"><option value="">كل الحالات</option>${Object.entries(CSTATUS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><button class="chip" id="cref">تحديث</button></div>
   <p class="help" style="margin-bottom:12px">تصل الشكاوى من مساعد الدردشة في المتجر. التنبيه الفوري (إيميل/تيليجرام) يعمل بعد ضبطه — انظر README.</p>
   <div class="list" id="clist"></div>`;
  const paint = () => { const f = $('#cf2').value; const cs = D.complaints.filter(c => !f || c.status === f);
    $('#clist').innerHTML = cs.length ? cs.map(c => `<button class="item" data-c="${c.id}" style="text-align:start;width:100%;flex-wrap:wrap"><div class="bd"><b>#${c.ref_no} · ${esc(c.customer_name)}</b><small dir="ltr">${esc(c.phone)}</small> <small>· ${new Date(c.created_at).toLocaleString('ar-AE', { timeZone: 'Asia/Dubai' })}${c.order_ref ? ' · طلب ' + esc(c.order_ref) : ''}</small><div class="cmsg">${esc(c.message.length > 160 ? c.message.slice(0, 160) + '…' : c.message)}</div></div><span class="st ${c.status}">${CSTATUS[c.status]}</span></button>`).join('') : `<div class="empty">لا توجد شكاوى.</div>`;
    $$('[data-c]').forEach(b => b.onclick = () => complaintSheet(D.complaints.find(c => c.id === b.dataset.c))); };
  $('#cf2').onchange = paint; $('#cref').onclick = () => reload().then(() => toast('تم التحديث')).catch(fail); paint();
}
function complaintSheet(c) {
  const wa = `https://wa.me/${c.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`مرحباً ${c.customer_name}، بخصوص شكواك رقم #${c.ref_no}`)}`;
  openSheet(`<h2>شكوى #${c.ref_no}<button class="nbtn" id="cx">${icon('close', 20)}</button></h2>
   <p><b>${esc(c.customer_name)}</b> · <span dir="ltr">${esc(c.phone)}</span>${c.order_ref ? ` · طلب <b>${esc(c.order_ref)}</b>` : ''}</p>
   <p class="help">${new Date(c.created_at).toLocaleString('ar-AE', { timeZone: 'Asia/Dubai' })} (توقيت الإمارات) · ${c.lang === 'en' ? 'English' : 'عربي'}${c.notified_at ? ' · أُرسل تنبيه' : ''}</p>
   <div class="cmsg" style="background:var(--bg2)">${esc(c.message)}</div>
   <label class="lb">الحالة</label><select class="field" id="cst">${Object.entries(CSTATUS).map(([k, v]) => `<option value="${k}" ${c.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
   <label class="lb">ملاحظات داخلية</label><textarea class="field" id="cnote">${esc(c.admin_note || '')}</textarea>
   <div class="actions"><button class="btn" id="csave">حفظ</button><a class="btn wa" target="_blank" rel="noopener" href="${wa}">${icon('wa', 18)} رد على واتساب</a><button type="button" class="btn red" id="cdel">${icon('trash', 18)} حذف</button></div>`);
  $('#cx').onclick = closeSheet;
  $('#csave').onclick = async () => { const { error } = await sb.from('complaints').update({ status: $('#cst').value, admin_note: $('#cnote').value }).eq('id', c.id); if (error) return fail(error); closeSheet(); toast('تم الحفظ'); reload(); };
  $('#cdel').onclick = async () => { if (!confirm('حذف الشكوى نهائياً؟')) return; const { error } = await sb.from('complaints').delete().eq('id', c.id); if (error) return fail(error); closeSheet(); toast('تم الحذف'); reload(); };
}

/* ---- products ---- */
function products() {
  const samples = D.products.filter(p => p.is_sample).length;
  $('#pane').innerHTML = `<div class="filters"><button class="btn sm" id="padd">${icon('plus', 16)} منتج جديد</button><input class="field" id="pq" placeholder="بحث…" style="height:36px;max-width:220px;font-size:14px">
   ${samples ? `<button class="chip" id="pdelSample" style="color:var(--danger)">حذف كل البيانات التجريبية (${samples})</button>` : ''}</div>
   ${samples ? `<p class="review">${samples} منتج عليه علامة «تجريبي». عدّل كل منتج بأسعارك الحقيقية وألغِ علامة «تجريبي»، أو احذفها كلها وأضف منتجاتك. اعرض فقط ما يحق لك إعادة بيعه.</p>` : ''}
   <div class="list" id="plist"></div>`;
  const paint = () => { const q = $('#pq').value.trim().toLowerCase();
    $('#plist').innerHTML = D.products.filter(p => !q || (p.name_ar + p.name_en + p.slug).toLowerCase().includes(q)).map(p => `<div class="item"><div class="th" style="background:linear-gradient(145deg,${p.color1},${p.color2})">${icon(p.icon, 22)}</div>
      <div class="bd"><b>${esc(p.name_ar)} <small>/ ${esc(p.name_en)}</small></b><small>${esc(D.cats.find(c => c.id === p.category_id)?.name_ar || '—')} · ${p.plans.length} خطط · ${p.plans.length ? 'من ' + money(Math.min(...p.plans.map(x => +x.price))) : ''}</small></div>
      ${p.is_sample ? '<span class="st pending">تجريبي</span>' : ''}${!p.active ? '<span class="st cancelled">مخفي</span>' : ''}${p.featured ? '<span class="st confirmed">مميز</span>' : ''}
      <button class="btn sm dark" data-ed="${p.id}">تعديل</button></div>`).join(''); 
    $$('[data-ed]').forEach(b => b.onclick = () => productSheet(D.products.find(p => p.id === b.dataset.ed))); };
  $('#pq').oninput = paint; paint();
  $('#padd').onclick = () => productSheet(null);
  const ds = $('#pdelSample'); if (ds) ds.onclick = async () => { if (!confirm('حذف كل المنتجات التجريبية وخططها نهائياً؟')) return;
    const { error } = await sb.from('products').delete().eq('is_sample', true); if (error) return fail(error); toast('تم حذف البيانات التجريبية'); reload(); };
}
const slugify = s => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item-' + Date.now().toString(36);
function planRow(pl = {}) {
  return `<div class="plan-ed" data-plan="${pl.id || ''}"><div class="row2"><div><label class="lb">المدة (عربي)</label><input class="field" name="label_ar" value="${esc(pl.label_ar || '')}" placeholder="شهر"></div><div><label class="lb">Label (EN)</label><input class="field" name="label_en" dir="ltr" value="${esc(pl.label_en || '')}" placeholder="1 month"></div></div>
   <div class="row3"><div><label class="lb">السعر (د.إ)</label><input class="field" name="price" type="number" step="0.01" min="0" inputmode="decimal" value="${pl.price ?? ''}"></div><div><label class="lb">قبل الخصم</label><input class="field" name="compare_price" type="number" step="0.01" min="0" inputmode="decimal" value="${pl.compare_price ?? ''}"></div><div><label class="lb">المخزون (فارغ = غير محدود)</label><input class="field" name="stock" type="number" min="0" inputmode="numeric" value="${pl.stock ?? ''}"></div></div>
   <div class="row3"><div><label class="lb">عدد الأشهر</label><input class="field" name="months" type="number" min="0" value="${pl.months ?? ''}"></div><label class="chk" style="margin-top:22px"><input type="checkbox" name="active" ${pl.active !== false ? 'checked' : ''}> مفعّلة</label><button type="button" class="chip" data-rmplan style="margin-top:20px;color:var(--danger)">حذف</button></div></div>`;
}
function productSheet(p) {
  const n = !p; p = p || { name_ar: '', name_en: '', icon: 'spark', color1: '#1d1d1f', color2: '#0071e3', active: true, featured: false, is_sample: false, plans: [], category_id: D.cats[0]?.id };
  openSheet(`<h2>${n ? 'منتج جديد' : 'تعديل المنتج'}<button class="nbtn" id="cx">${icon('close', 20)}</button></h2><form id="pf">
   <div class="row2"><div><label class="lb">الاسم (عربي)</label><input class="field" name="name_ar" required value="${esc(p.name_ar)}"></div><div><label class="lb">Name (EN)</label><input class="field" name="name_en" dir="ltr" required value="${esc(p.name_en)}"></div></div>
   <div class="row2"><div><label class="lb">وصف قصير</label><input class="field" name="tagline_ar" value="${esc(p.tagline_ar)}"></div><div><label class="lb">Tagline (EN)</label><input class="field" name="tagline_en" dir="ltr" value="${esc(p.tagline_en)}"></div></div>
   <div class="row2"><div><label class="lb">القسم</label><select class="field" name="category_id">${D.cats.map(c => `<option value="${c.id}" ${c.id === p.category_id ? 'selected' : ''}>${esc(c.name_ar)}</option>`).join('')}</select></div><div><label class="lb">الرابط (slug)</label><input class="field" name="slug" dir="ltr" value="${esc(p.slug || '')}" placeholder="netflix"></div></div>
   <label class="lb">الوصف (عربي)</label><textarea class="field" name="description_ar">${esc(p.description_ar)}</textarea>
   <label class="lb">Description (EN)</label><textarea class="field" name="description_en" dir="ltr">${esc(p.description_en)}</textarea>
   <label class="lb">تعليمات التسليم (عربي) — تظهر للعميل</label><textarea class="field" name="delivery_ar">${esc(p.delivery_ar)}</textarea>
   <label class="lb">Delivery instructions (EN)</label><textarea class="field" name="delivery_en" dir="ltr">${esc(p.delivery_en)}</textarea>
   <div class="row3"><div><label class="lb">الأيقونة</label><select class="field" name="icon">${ICONS_LIST.map(i => `<option ${i === p.icon ? 'selected' : ''}>${i}</option>`).join('')}</select></div><div><label class="lb">لون 1</label><input class="field" type="color" name="color1" value="${p.color1}"></div><div><label class="lb">لون 2</label><input class="field" type="color" name="color2" value="${p.color2}"></div></div>
   <label class="lb">صورة (اختياري — صورتك الخاصة، لا تستخدم شعارات منسوخة)</label><input class="field" type="file" id="pimg" accept="image/*" style="padding-top:10px">${p.image_url ? `<p class="help"><a class="link" href="${esc(p.image_url)}" target="_blank">الصورة الحالية</a> · <label><input type="checkbox" id="rmimg"> إزالة</label></p>` : ''}
   <label class="chk"><input type="checkbox" name="active" ${p.active ? 'checked' : ''}> ظاهر في المتجر</label>
   <label class="chk"><input type="checkbox" name="featured" ${p.featured ? 'checked' : ''}> مميز (يظهر في الواجهة)</label>
   <label class="chk"><input type="checkbox" name="is_sample" ${p.is_sample ? 'checked' : ''}> بيانات تجريبية (ألغِ العلامة بعد وضع سعرك الحقيقي)</label>
   <h3 style="margin-top:16px">الخطط والأسعار</h3><div id="plansEd">${p.plans.map(planRow).join('')}</div>
   <button type="button" class="chip" id="addPlan">${icon('plus', 14)} إضافة خطة</button>
   <div class="actions"><button class="btn" id="psave">حفظ</button>${n ? '' : `<button type="button" class="btn red" id="pdel">${icon('trash', 18)} حذف المنتج</button>`}</div></form>`);
  $('#cx').onclick = closeSheet;
  $('#addPlan').onclick = () => $('#plansEd').insertAdjacentHTML('beforeend', planRow());
  $('#plansEd').onclick = e => { if (e.target.closest('[data-rmplan]')) e.target.closest('.plan-ed').remove(); };
  if (!n) $('#pdel').onclick = async () => { if (!confirm('حذف المنتج نهائياً؟')) return; const { error } = await sb.from('products').delete().eq('id', p.id); if (error) return fail(error); closeSheet(); toast('تم الحذف'); reload(); };
  $('#pf').onsubmit = async e => { e.preventDefault(); const f = e.target; const btn = $('#psave'); btn.disabled = true;
    try {
      const v = k => f.elements[k].value.trim(), ck = k => f.elements[k].checked;
      const row = { name_ar: v('name_ar'), name_en: v('name_en'), tagline_ar: v('tagline_ar'), tagline_en: v('tagline_en'), category_id: v('category_id'), slug: v('slug') ? slugify(v('slug')) : slugify(v('name_en')),
        description_ar: v('description_ar'), description_en: v('description_en'), delivery_ar: v('delivery_ar'), delivery_en: v('delivery_en'), icon: v('icon'), color1: v('color1'), color2: v('color2'),
        active: ck('active'), featured: ck('featured'), is_sample: ck('is_sample') };
      const file = $('#pimg').files[0];
      if (file) { const path = `${row.slug}-${Date.now()}.${(file.name.split('.').pop() || 'jpg').toLowerCase()}`;
        const up = await sb.storage.from('product-images').upload(path, file, { upsert: true, contentType: file.type }); if (up.error) throw up.error;
        row.image_url = sb.storage.from('product-images').getPublicUrl(path).data.publicUrl; }
      else if ($('#rmimg')?.checked) row.image_url = null;
      let id = p.id;
      if (n) { row.sort = D.products.length; const r = await sb.from('products').insert(row).select('id').single(); if (r.error) throw r.error; id = r.data.id; }
      else { const r = await sb.from('products').update(row).eq('id', id); if (r.error) throw r.error; }
      const eds = $$('.plan-ed'); const keep = [];
      for (const [i, el] of eds.entries()) { const g = k => el.querySelector(`[name=${k}]`); const num = k => g(k).value === '' ? null : Number(g(k).value);
        if (!g('label_ar').value.trim() || g('price').value === '') continue;
        const pr = { product_id: id, label_ar: g('label_ar').value.trim(), label_en: g('label_en').value.trim() || g('label_ar').value.trim(), price: num('price'), compare_price: num('compare_price'), stock: num('stock'), months: num('months'), active: g('active').checked, sort: i };
        if (el.dataset.plan) { const r = await sb.from('plans').update(pr).eq('id', el.dataset.plan); if (r.error) throw r.error; keep.push(el.dataset.plan); }
        else { const r = await sb.from('plans').insert(pr).select('id').single(); if (r.error) throw r.error; keep.push(r.data.id); } }
      const gone = (p.plans || []).filter(x => !keep.includes(x.id)).map(x => x.id);
      if (gone.length) { const r = await sb.from('plans').delete().in('id', gone); if (r.error) throw r.error; }
      closeSheet(); toast('تم الحفظ'); reload();
    } catch (x) { fail(x); btn.disabled = false; } };
}

/* ---- categories ---- */
function cats() {
  $('#pane').innerHTML = `<div class="filters"><button class="btn sm" id="cadd">${icon('plus', 16)} قسم جديد</button></div><div class="list">${D.cats.map(c => `<div class="item"><div class="th" style="background:${c.color}">${icon(c.icon, 22)}</div><div class="bd"><b>${esc(c.name_ar)} / ${esc(c.name_en)}</b><small dir="ltr">${c.id} · ${D.products.filter(p => p.category_id === c.id).length} منتج</small></div>${!c.active ? '<span class="st cancelled">مخفي</span>' : ''}<button class="btn sm dark" data-ce="${c.id}">تعديل</button></div>`).join('')}</div>`;
  $('#cadd').onclick = () => catSheet(null); $$('[data-ce]').forEach(b => b.onclick = () => catSheet(D.cats.find(c => c.id === b.dataset.ce)));
}
function catSheet(c) {
  const n = !c; c = c || { id: '', name_ar: '', name_en: '', icon: 'spark', color: '#0071e3', sort: D.cats.length, active: true };
  openSheet(`<h2>${n ? 'قسم جديد' : 'تعديل القسم'}<button class="nbtn" id="cx">${icon('close', 20)}</button></h2><form id="cf">
   <div class="row2"><div><label class="lb">الاسم (عربي)</label><input class="field" name="name_ar" required value="${esc(c.name_ar)}"></div><div><label class="lb">Name (EN)</label><input class="field" name="name_en" dir="ltr" required value="${esc(c.name_en)}"></div></div>
   <div class="row3"><div><label class="lb">المعرّف</label><input class="field" name="id" dir="ltr" value="${esc(c.id)}" ${n ? '' : 'readonly'} placeholder="streaming"></div><div><label class="lb">الأيقونة</label><select class="field" name="icon">${ICONS_LIST.map(i => `<option ${i === c.icon ? 'selected' : ''}>${i}</option>`).join('')}</select></div><div><label class="lb">اللون</label><input class="field" type="color" name="color" value="${c.color}"></div></div>
   <div class="row2"><div><label class="lb">الترتيب</label><input class="field" type="number" name="sort" value="${c.sort}"></div><label class="chk" style="margin-top:30px"><input type="checkbox" name="active" ${c.active ? 'checked' : ''}> ظاهر</label></div>
   <div class="actions"><button class="btn">حفظ</button>${n ? '' : `<button type="button" class="btn red" id="cdel">حذف</button>`}</div></form>`);
  $('#cx').onclick = closeSheet;
  if (!n) $('#cdel').onclick = async () => { if (!confirm('حذف القسم؟ المنتجات بتبقى بدون قسم.')) return; const { error } = await sb.from('categories').delete().eq('id', c.id); if (error) return fail(error); closeSheet(); reload(); };
  $('#cf').onsubmit = async e => { e.preventDefault(); const f = e.target;
    const row = { id: slugify(f.elements.id.value || f.elements.name_en.value), name_ar: f.elements.name_ar.value.trim(), name_en: f.elements.name_en.value.trim(), icon: f.elements.icon.value, color: f.elements.color.value, sort: +f.elements.sort.value || 0, active: f.elements.active.checked };
    const { error } = n ? await sb.from('categories').insert(row) : await sb.from('categories').update(row).eq('id', c.id);
    if (error) return fail(error); closeSheet(); toast('تم الحفظ'); reload(); };
}

/* ---- settings ---- */
function settings() {
  const s = D.settings;
  $('#pane').innerHTML = `<form id="sf" style="max-width:640px;padding-bottom:60px">
   <h3>هوية المتجر</h3>
   <div class="row2"><div><label class="lb">اسم المتجر (عربي)</label><input class="field" name="store_name_ar" value="${esc(s.store_name_ar)}"></div><div><label class="lb">Store name (EN)</label><input class="field" name="store_name_en" dir="ltr" value="${esc(s.store_name_en)}"></div></div>
   <label class="lb">الشعار (عربي) — جملتان بينهما نقطة</label><input class="field" name="tagline_ar" value="${esc(s.tagline_ar)}">
   <label class="lb">Tagline (EN)</label><input class="field" name="tagline_en" dir="ltr" value="${esc(s.tagline_en)}">
   <h3 style="margin-top:22px">الطلبات</h3>
   <label class="lb">رقم واتساب المتجر (بالصيغة الدولية)</label><input class="field" name="whatsapp" dir="ltr" inputmode="tel" placeholder="9715XXXXXXXX" value="${esc(s.whatsapp)}">
   <p class="help">تُرسل رسائل الطلبات لهذا الرقم. بدون الرقم لا يظهر زر واتساب للعميل.</p>
   <label class="lb">شريط إعلان (عربي) — اختياري</label><input class="field" name="announcement_ar" value="${esc(s.announcement_ar)}">
   <label class="lb">Announcement (EN)</label><input class="field" name="announcement_en" dir="ltr" value="${esc(s.announcement_en)}">
   <label class="chk"><input type="checkbox" name="show_sample_banner" ${s.show_sample_banner ? 'checked' : ''}> إظهار شريط «وضع التجربة» ما دام هناك منتجات تجريبية</label>
   <div class="actions"><button class="btn">حفظ الإعدادات</button></div></form>
   <form id="pwf" style="max-width:640px;padding-bottom:30px"><h3>الدفع الإلكتروني</h3><p class="help">الإصدار الحالي يستقبل الطلبات عبر واتساب. الهيكل جاهز لربط Stripe أو Tap Payments بعد فتح حساب تاجر (انظر ملف README في المشروع).</p>
   <h3 style="margin-top:22px">تغيير كلمة المرور</h3><input class="field" id="npw" type="password" dir="ltr" autocomplete="new-password" placeholder="كلمة مرور جديدة (10 أحرف على الأقل)" minlength="10"><div class="actions"><button class="btn dark">تغيير</button></div></form>`;
  $('#sf').onsubmit = async e => { e.preventDefault(); const f = e.target; const row = {};
    ['store_name_ar', 'store_name_en', 'tagline_ar', 'tagline_en', 'announcement_ar', 'announcement_en'].forEach(k => row[k] = f.elements[k].value.trim());
    row.whatsapp = f.elements.whatsapp.value.replace(/\D/g, ''); row.show_sample_banner = f.elements.show_sample_banner.checked;
    const { error } = await sb.from('settings').update(row).eq('id', 1); if (error) return fail(error); toast('تم حفظ الإعدادات'); reload(); };
  $('#pwf').onsubmit = async e => { e.preventDefault(); const pw = $('#npw').value; if (pw.length < 10) return toast('كلمة المرور قصيرة', 'close');
    const { error } = await sb.auth.updateUser({ password: pw }); if (error) return fail(error); $('#npw').value = ''; toast('تم تغيير كلمة المرور'); };
}
boot().catch(fail);
})();
