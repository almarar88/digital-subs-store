// Store configuration. Public values only (the publishable key is safe to expose; data is protected by Row Level Security).
window.STORE_CONFIG = {
  supabaseUrl: "https://qkyxogyriqhupjwtghhq.supabase.co",
  supabaseKey: "sb_publishable_m704vhdf9Ie_IKTK45NWow_SiVdhs0S",
  version: "1.0.0",
  // Payment providers. v1 = WhatsApp order. Stripe / Tap can be switched on later
  // after creating a merchant account and deploying the checkout function (see README > Payments).
  payments: {
    stripe: { enabled: false, checkoutFunction: "create-checkout-stripe" },
    tap:    { enabled: false, checkoutFunction: "create-checkout-tap" }
  }
};
