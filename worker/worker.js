// Code (كود) customer-service AI proxy — Cloudflare Worker (Workers AI binding; no API keys anywhere).
// Answers only about the store, grounded in the live catalogue read from Supabase (public, RLS-protected data).
// Complaints are NOT handled here: the chat widget files them via the Supabase RPC `file_complaint`.
const SUPABASE_URL = 'https://qkyxogyriqhupjwtghhq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_m704vhdf9Ie_IKTK45NWow_SiVdhs0S'; // publishable (public) key
const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const ORIGINS = ['https://almarar88.github.io', 'http://localhost:18923', 'http://127.0.0.1:18923'];
const MAX_MSG = 400, MAX_TURNS = 6;
let KB = null, KBT = 0;

async function sb(path) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: { apikey: SUPABASE_KEY } });
  if (!r.ok) throw new Error('db ' + r.status);
  return r.json();
}
async function kb() {
  if (KB && Date.now() - KBT < 120e3) return KB;
  const [s, cats, prods] = await Promise.all([sb('settings?select=store_name_ar,store_name_en,whatsapp&id=eq.1'), sb('categories?select=id,name_ar,name_en&active=eq.true&order=sort'), sb('products?select=slug,name_ar,name_en,category_id,tagline_ar,tagline_en,delivery_ar,is_sample,plans(label_ar,label_en,price,stock,active)&active=eq.true&order=sort')]);
  const st = s[0] || {};
  const catName = Object.fromEntries(cats.map(c => [c.id, `${c.name_ar} / ${c.name_en}`]));
  const lines = prods.map(p => {
    const plans = (p.plans || []).filter(x => x.active).map(x => `${x.label_ar} (${x.label_en}): ${Number(x.price)} AED${x.stock === 0 ? ' [نفد/sold out]' : ''}`).join('؛ ');
    return `- ${p.name_ar} / ${p.name_en} [${catName[p.category_id] || ''}]${p.is_sample ? ' {SAMPLE: placeholder price, not a confirmed offer}' : ''}: ${plans}. رابط: #/p/${p.slug}`;
  });
  KB = { st, text: lines.join('\n'), anySample: prods.some(p => p.is_sample), hasWa: !!st.whatsapp };
  KBT = Date.now();
  return KB;
}

const POLICY = `طريقة الطلب: يختار العميل الاشتراك والمدة ويضيفه للسلة، ثم يكتب اسمه ورقم جواله في صفحة إتمام الطلب، فيحصل على رقم طلب وتُفتح رسالة جاهزة على واتساب للمتجر. المتجر يرد بتفاصيل الدفع، وبعد تأكيد الدفع يرسل تفاصيل التفعيل حسب تعليمات التسليم في صفحة كل منتج.
الدفع: حالياً يتم الاتفاق على الدفع عبر واتساب فقط. الدفع بالبطاقة غير متاح بعد.
مدة التسليم، سياسة الاسترجاع، المنطقة المدعومة لكل خدمة، الضريبة: لم يحددها المتجر نهائياً بعد. لا تعطِ أي تفاصيل عنها؛ قل إن المتجر يؤكدها عبر واتساب واعرض تسجيل شكوى أو استفسار.
الأسعار بالدرهم الإماراتي. الصفحات: #/how طريقة الطلب، #/faq الأسئلة، #/terms الشروط، #/refund الاسترجاع.`;

function system(k, lang) {
  return `أنت «مساعد متجر ${k.st.store_name_ar || 'كود'}»، خدمة عملاء متجر اشتراكات رقمية في الإمارات (${k.st.store_name_en || 'Code'} Store).
مهمتك محدودة: (1) الإجابة باختصار عن منتجات المتجر وأسعاره وطريقة الطلب فقط، من البيانات أدناه حصراً. (2) مساعدة العميل في تسجيل شكوى.
قواعد صارمة:
- لا تخترع أي سعر أو منتج أو سياسة أو مدة أو وعد أو خصم. إذا لم تجد المعلومة في البيانات قل إنك ما تعرف، واقترح واتساب المتجر أو تسجيل شكوى.
- المنتجات المعلّمة SAMPLE أسعارها تجريبية وغير مؤكدة: إذا سُئلت عنها اذكر أن السعر تجريبي ويؤكده المتجر.
- أي سؤال خارج المتجر (معلومات عامة، رياضة، برمجة، سياسة، دين، واجبات، كتابة نصوص، إلخ) ارفضه بلطف بهذه الصيغة حرفياً تقريباً: ${lang === 'en' ? '"Sorry, I can only help with Code Store’s products, prices and orders — or log a complaint for you."' : '«المعذرة، أقدر أساعدك بس في منتجات متجر كود وأسعارها وطريقة الطلب، أو أسجّل لك شكوى.»'}
- لا تطلب ولا تقبل كلمات مرور أو بيانات بطاقات أو حسابات. لا تبع ولا تَعِد بأي شيء خارج القائمة (مثل حسابات أو بطاقات مولّدة أو رفع متابعين).
- إذا سأل سؤالاً عاماً عن سياسة الاسترجاع أو الشروط (بدون مشكلة فعلية)، أجب من <سياسات> واذكر صفحة #/refund واجعل action = "none".
- إذا اشتكى العميل أو ذكر مشكلة فعلية في طلب أو تفعيل أو دفع، أو طلب استرجاع مبلغه، اجعل action = "complaint" وقل له باختصار إنك بتسجل شكواه الحين.
- إذا طلب التواصل مع شخص أو المتجر، اجعل action = "whatsapp"${k.hasWa ? '' : ' (ملاحظة: رقم واتساب المتجر غير مضبوط بعد، فاقترح تسجيل شكوى/استفسار بدلاً منه واجعل action = "complaint")'}.
- لغة الرد: ${lang === 'en' ? 'English, short and friendly' : 'لهجة خليجية إماراتية بسيطة ومهذبة'}؛ جملتان إلى أربع جمل كحد أقصى، بدون Markdown ثقيل. يمكنك ذكر رابط المنتج مثل #/p/netflix.
- أعد JSON فقط بالشكل: {"reply": "...", "action": "none" | "complaint" | "whatsapp"}.

<سياسات>
${POLICY}
</سياسات>
<منتجات>
${k.text}
</منتجات>`;
}

const COMPLAINT_RE = /(شكو|اشتك|مشكل|ما اشتغل|ما يشتغل|مايشتغل|ما وصل|ماوصل|ما استلمت|تأخر|تاخر|نصب|خربان|complain|problem|issue|not working|didn'?t (get|receive)|scam|broken|(ابي|أبي|ابغى|أبغى|ابغي|أريد|اريد|want|need).{0,12}(استرجاع|استرداد|ارجاع|إرجاع|فلوسي|refund))/i;

function cors(origin) {
  const o = ORIGINS.includes(origin) ? origin : ORIGINS[0];
  return { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600', 'Vary': 'Origin' };
}
const J = (obj, status, origin) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(origin) } });

function parse(raw) {
  if (raw && typeof raw === 'object') return raw;
  const s = String(raw || '');
  const m = s.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch {} }
  return { reply: s.trim(), action: 'none' };
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    const url = new URL(req.url);
    if (url.pathname === '/health') return J({ ok: true, model: MODEL }, 200, origin);
    if (req.method !== 'POST' || url.pathname !== '/chat') return J({ error: 'not_found' }, 404, origin);
    if (!ORIGINS.includes(origin)) return J({ error: 'origin_not_allowed' }, 403, origin);
    const len = +(req.headers.get('Content-Length') || 0); if (len > 8000) return J({ error: 'too_large' }, 413, origin);
    const ip = req.headers.get('CF-Connecting-IP') || 'x';
    const a = await env.RL_IP.limit({ key: ip }); const g = await env.RL_ALL.limit({ key: 'all' });
    if (!a.success || !g.success) return J({ error: 'rate', reply: 'وصلت للحد المؤقت للرسائل، جرّب بعد دقيقة.', reply_en: 'Too many messages — try again in a minute.' }, 429, origin);
    let body; try { body = await req.json(); } catch { return J({ error: 'json' }, 400, origin); }
    const lang = body.lang === 'en' ? 'en' : 'ar';
    const msgs = (Array.isArray(body.messages) ? body.messages : []).slice(-MAX_TURNS)
      .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map(m => ({ role: m.role, content: m.content.slice(0, MAX_MSG) }));
    if (!msgs.length || msgs[msgs.length - 1].role !== 'user' || msgs[msgs.length - 1].content.trim().length < 1) return J({ error: 'empty' }, 400, origin);
    const last = msgs[msgs.length - 1].content;
    try {
      const k = await kb();
      const r = await env.AI.run(MODEL, {
        messages: [{ role: 'system', content: system(k, lang) }, ...msgs],
        max_tokens: 260, temperature: 0.1,
        response_format: { type: 'json_schema', json_schema: { type: 'object', properties: { reply: { type: 'string' }, action: { type: 'string', enum: ['none', 'complaint', 'whatsapp'] } }, required: ['reply', 'action'] } }
      });
      const out = parse(r && (r.response ?? r.result?.response));
      let action = ['none', 'complaint', 'whatsapp'].includes(out.action) ? out.action : 'none';
      if (COMPLAINT_RE.test(last)) action = 'complaint';
      else if (/(سياس|شروط|policy|terms)/i.test(last) && action === 'complaint') action = 'none';
      if (action === 'whatsapp' && !k.hasWa) action = 'complaint';
      let reply = String(out.reply || '').replace(/\*\*/g, '').slice(0, 700).trim() || (lang === 'en' ? 'Sorry, I can only help with store questions.' : 'المعذرة، أقدر أساعدك بس في أسئلة المتجر.');
      if (action === 'complaint') reply = lang === 'en' ? 'Sorry about that. Let me log your complaint and send it straight to the store team — just fill in the short form below.' : 'آسفين على هالشي. بسجّل شكواك الحين وتوصل لإدارة المتجر مباشرة، بس عبّ البيانات تحت.';
      else if (k.anySample && /\d/.test(reply) && /(درهم|د\.إ|AED)/i.test(reply)) reply += lang === 'en' ? ' (Prices shown are currently sample prices; the store confirms the final price.)' : ' (الأسعار الحالية تجريبية، والمتجر يؤكد السعر النهائي.)';
      return J({ reply, action }, 200, origin);
    } catch (e) {
      return J({ error: 'ai', reply: lang === 'en' ? 'The assistant is unavailable right now. You can still file a complaint below.' : 'المساعد مب متاح الحين. تقدر تسجل شكواك من الزر تحت.', action: 'complaint' }, 200, origin);
    }
  }
};
