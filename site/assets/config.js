// Store configuration. Public values only (the publishable key is safe to expose; data is protected by Row Level Security).
window.STORE_CONFIG = {
  supabaseUrl: "https://qkyxogyriqhupjwtghhq.supabase.co",
  supabaseKey: "sb_publishable_m704vhdf9Ie_IKTK45NWow_SiVdhs0S",
  version: "1.2.1",
  // Customer-service AI (Cloudflare Worker, Workers AI; no keys in the browser)
  chatUrl: "https://tazeed-support-ai.amlab-q7.workers.dev/chat",
  // Complaint notification function (Supabase Edge Function; the anon JWT below is public by design)
  notifyUrl: "https://qkyxogyriqhupjwtghhq.supabase.co/functions/v1/notify-complaint",
  anonJwt: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFreXhvZ3lyaXFodXBqd3RnaGhxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2NzA2NzEsImV4cCI6MjExMTI0NjY3MX0.my4cIp2JnrLtAzpS-Ro3j9XX1mUzbVzYxoQgaIV7ako",
  // Payment providers. v1 = WhatsApp order. Stripe / Tap can be switched on later
  // after creating a merchant account and deploying the checkout function (see README > Payments).
  payments: {
    stripe: { enabled: false, checkoutFunction: "create-checkout-stripe" },
    tap:    { enabled: false, checkoutFunction: "create-checkout-tap" }
  }
};
