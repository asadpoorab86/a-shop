# A-Shop Backend — Arianet BaaS

پروژه بک‌اند: `a-shop` در Region تهران ۱ (`thr-1`)، پلن رایگان.

Endpoint: `https://mdqvzuecofbqrvex4wmj.baas.arianet.app`

## روش اصلی: Arianet Git Deploy (خودکار با Push)

ریپوی گیت‌هاب `a-shop` را در پنل آریانت، از بخش **Git و Deploy**، به این پروژه وصل کنید. با هر Push روی شاخه اصلی (`main`) آریانت به‌ترتیب:

1. مایگریشن‌های `arianet/migrations/` را به ترتیب نام، همه در یک تراکنش، اجرا می‌کند:
   - `0001_schema.sql` — جدول‌ها، ایندکس‌ها، RLS و Policyها، تریگر ساخت پروفایل، محافظت از نقش مدیر و تابع اتمیک `place_order`
   - `0002_seed.sql` — دسته‌ها، برندها، ۷۲ محصول، ۱۴۴ دیدگاه نمونه، کدهای تخفیف و بنرها
2. تنظیمات `arianet/config.toml` را اعمال می‌کند (Site URL و Redirectهای Auth روی آدرس GitHub Pages، ورود ایمیلی و موبایلی فعال، ورود ناشناس غیرفعال).
3. با `npm run build` خروجی `dist/` را می‌سازد و ممکن است نسخه تکراری سایت استاتیک را روی دامنه آریانت منتشر کند؛ آدرس اصلی تکلیف GitHub Pages است: `https://asadpoorab86.github.io/a-shop/`

هر مایگریشن فقط یک بار اجرا می‌شود؛ بعد از اجرا فایلش را ویرایش نکنید (دیپلوی با خطای `migration_changed` رد می‌شود) و تغییر بعدی را در فایل مایگریشن جدید بیاورید. داخل فایل‌های مایگریشن `BEGIN`/`COMMIT` نگذارید؛ تراکنش را خود آریانت مدیریت می‌کند.

## روش جایگزین: اجرای دستی در SQL Editor

فایل‌های این پوشه (`backend/`) نسخه‌های دستی همان مایگریشن‌ها هستند و فقط وقتی لازم‌اند که اتصال Git فعال نباشد:

1. `schema.sql` — همان محتوای `0001_schema.sql`
2. `seed.sql` — همان محتوای `0002_seed.sql`، با `BEGIN`/`COMMIT` برای اجرای دستی

هر دو فایل idempotent هستند و اجرای دوباره‌شان داده تکراری نمی‌سازد. در اجرای دوباره seed، موجودی زنده محصولات بازنویسی نمی‌شود. اگر مایگریشن‌ها قبلاً با Git Deploy اجرا شده‌اند، اجرای دستی دوباره لازم نیست. در این روش، Site URL و Redirectهای Auth را هم دستی در تنظیمات Auth پنل روی آدرس GitHub Pages بگذارید.

## جدول‌ها

`categories`، `brands`، `products`، `profiles`، `addresses`، `cart_items`، `favorites`، `coupons`، `orders`، `order_items`، `reviews`، `questions`، `banners`

## بعد از راه‌اندازی بک‌اند

- کلید عمومی Anon/Publishable در `js/config.js` قرار دارد. Service/Secret Key هرگز وارد فرانت‌اند نمی‌شود.
- حساب آزمایشی `demo@a-shop.ir` و حساب مدیر را از بخش Auth پنل بسازید.
- مدیرکردن کاربر:

```sql
update public.profiles set role='admin' where email='admin@a-shop.ir';
```

- تست سریع: سایت را باز کنید، وضعیت بک‌اند در فوتر باید «متصل» شود؛ سپس یک سفارش آزمایشی ثبت و کم‌شدن موجودی را در جدول `products` بررسی کنید.
- پلن رایگان پس از ۷ روز بی‌درخواستی متوقف می‌شود و با اولین درخواست بیدار می‌شود؛ پیش از ارائه سایت را یک بار باز کنید.
