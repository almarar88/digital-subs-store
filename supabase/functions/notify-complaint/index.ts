// notify-complaint — sends the store owner a notification for a newly filed complaint.
// Called by the chat widget right after `file_complaint` returns. It only takes the complaint id,
// re-reads the complaint with the service role (so callers can't inject content), and only sends
// once per complaint, within 15 minutes of filing.
// Channels (configure as Supabase secrets — nothing is stored in the site):
//   Email via Resend:  RESEND_API_KEY, NOTIFY_EMAIL_TO, NOTIFY_EMAIL_FROM (a sender on a domain verified in Resend)
//   Telegram:          TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = ["https://almarar88.github.io", "http://localhost:18923", "http://127.0.0.1:18923"];
const cors = (o: string) => ({
  "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0],
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const esc = (s: string) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") || "";
  const H = { ...cors(origin), "Content-Type": "application/json" };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "method" }), { status: 405, headers: H });
  let id = "";
  try { id = String((await req.json()).id || ""); } catch { /* ignore */ }
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response(JSON.stringify({ error: "id" }), { status: 400, headers: H });

  const env = (k: string) => Deno.env.get(k) || "";
  const emailOn = !!(env("RESEND_API_KEY") && env("NOTIFY_EMAIL_TO") && env("NOTIFY_EMAIL_FROM"));
  const tgOn = !!(env("TELEGRAM_BOT_TOKEN") && env("TELEGRAM_CHAT_ID"));
  if (!emailOn && !tgOn) return new Response(JSON.stringify({ sent: false, configured: false }), { headers: H });

  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
  const { data: c } = await db.from("complaints").select("*").eq("id", id).maybeSingle();
  if (!c || c.notified_at || Date.now() - new Date(c.created_at).getTime() > 15 * 60e3) {
    return new Response(JSON.stringify({ sent: false }), { headers: H });
  }
  // claim it first so concurrent calls can't double-send
  const { data: claimed } = await db.from("complaints").update({ notified_at: new Date().toISOString() }).eq("id", id).is("notified_at", null).select("id");
  if (!claimed?.length) return new Response(JSON.stringify({ sent: false }), { headers: H });

  const when = new Date(c.created_at).toLocaleString("en-GB", { timeZone: "Asia/Dubai" }) + " (Dubai, UTC+4)";
  const lines = [`شكوى جديدة #${c.ref_no}`, `الاسم: ${c.customer_name}`, `الجوال: ${c.phone}`, `رقم الطلب: ${c.order_ref || "—"}`, `الوقت: ${when}`, ``, c.message];
  const admin = "https://almarar88.github.io/digital-subs-store/admin/#complaints";
  const results: Record<string, boolean> = {};
  if (emailOn) {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env("NOTIFY_EMAIL_FROM"), to: env("NOTIFY_EMAIL_TO").split(",").map((s) => s.trim()),
        subject: `شكوى جديدة #${c.ref_no} — ${c.customer_name}`,
        html: `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px">${lines.map(esc).join("<br>")}<br><br><a href="${admin}">فتح لوحة التحكم</a></div>`,
        text: lines.join("\n") + `\n\n${admin}`,
      }),
    });
    results.email = r.ok;
  }
  if (tgOn) {
    const r = await fetch(`https://api.telegram.org/bot${env("TELEGRAM_BOT_TOKEN")}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: env("TELEGRAM_CHAT_ID"), text: lines.join("\n") + `\n\n${admin}`, disable_web_page_preview: true }),
    });
    results.telegram = r.ok;
  }
  if (!Object.values(results).some(Boolean)) await db.from("complaints").update({ notified_at: null }).eq("id", id);
  return new Response(JSON.stringify({ sent: Object.values(results).some(Boolean), results }), { headers: H });
});
