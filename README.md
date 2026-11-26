# متجر الاشتراكات — Digital Subscriptions Store (v1.0.0)

Apple‑style, Arabic‑first (RTL) storefront for digital subscriptions, priced in AED, with an English toggle, dark/light mode and a protected admin panel.

- **Store:** https://almarar88.github.io/digital-subs-store/
- **Admin:** https://almarar88.github.io/digital-subs-store/admin/
- Admin credentials are **not** in this repo. They are kept on the owner's box at `/workspace/digital-subs-store-private/admin-credentials.txt`. Change the password after first login (Admin › الإعدادات › تغيير كلمة المرور).

## Stack
- Static site (vanilla HTML/CSS/JS, no build step) in `site/`, hosted on GitHub Pages (deployed by `.github/workflows/pages.yml` on every push to `main`).
- Supabase project `digital-subs-store` (`qkyxogyriqhupjwtghhq`, region ap-south-1): Postgres + Auth + Storage.
  - Tables: `settings`, `categories`, `products`, `plans`, `orders`, `admins`. Schema: `supabase/schema.sql`.
  - Row Level Security: the public can only read active catalogue rows and settings. Only users listed in `admins` can write or read orders.
  - Orders are created through the `place_order` function, which re‑reads prices from the database (client prices are never trusted) and checks stock.
  - Storage bucket `product-images` (public read, admin write) for your own product images.

## What the owner must fill in
1. **WhatsApp number** — Admin › الإعدادات (international format, e.g. 9715XXXXXXXX). Without it, customers can still place orders but the WhatsApp button is hidden.
2. **Products & prices** — all 22 seeded products are **SAMPLE DATA** with placeholder prices (tagged «تجريبي» and shown with a preview banner). Edit each one (and untick «بيانات تجريبية»), or use «حذف كل البيانات التجريبية» and add your own. List only products you are authorised to resell.
3. **Delivery instructions** per product (shown to customers on the product page).
4. **FAQ / Terms / Refund policy** — templates in `site/assets/app.js` (`PAGES`), marked "to be reviewed". Fill the bracketed parts and have them reviewed.
5. **Store name / tagline** — Admin › الإعدادات (default «متجر الاشتراكات» / "Subs Store").

## Payments
- **v1 (live):** order → reference number saved in Supabase → customer sends a prepared WhatsApp message → you confirm payment and update the order status in Admin.
- **Later (structure ready):** `STORE_CONFIG.payments` in `site/assets/config.js` has `stripe` and `tap` switches and the checkout UI already shows a disabled "Card (Apple Pay / Visa)" option. To enable:
  1. Open a merchant account (Stripe or Tap Payments — Tap supports UAE cards/Apple Pay).
  2. Deploy a Supabase Edge Function (`create-checkout-stripe` / `create-checkout-tap`) that takes the `order_no`, reads the total from `orders`, creates a checkout session with the secret key (stored as a Supabase secret, never in the site), and returns the redirect URL.
  3. Add a webhook function that sets `orders.payment_status = 'paid'`.
  4. Flip `enabled: true` and wire the card option in `bindCheckout()`.

## Local preview
```
cd site && python3 -m http.server 18923
python3 scripts/test.py http://localhost:18923/ webkit   # iPhone 15 Pro smoke test
```
Re‑generate sample data: `python3 scripts/seed.py` (writes `supabase/seed.sql` and `site/data/sample.json`).

Brand names are used as text only to identify services; no brand logos are included.
