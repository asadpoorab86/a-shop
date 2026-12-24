/* A-Shop view — shopping guide / magazine. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const icon = A.icon;
  const ui = A.ui;
  const { photo } = A.visuals;

  const POSTS = [
    ["راهنمای خرید گوشی در ۲۰۲۶", "اول بودجه و اولویت را مشخص کنید: دوربین، باتری، نمایشگر یا قدرت پردازش. برای استفاده روزمره، میان‌رده‌های جدید معمولاً بهترین ارزش خرید را دارند؛ پرچم‌دارها برای دوربین و عملکرد طولانی‌مدت مناسب‌ترند.", "mobile-phone-hand.webp", "موبایل و تبلت"],
    ["لپ‌تاپ دانشجویی یا گیمینگ؟", "دانشجو به وزن کم، باتری و SSD سریع نیاز دارد. لپ‌تاپ گیمینگ کارت گرافیک جدا و خنک‌کننده قوی‌تر دارد، اما سنگین‌تر است و باتری کوتاه‌تری دارد.", "laptop-ultrabook-window.webp", "لپ‌تاپ"],
    ["هدفون حذف نویز چطور کار می‌کند؟", "میکروفون‌ها صدای محیط را می‌گیرند و موج مخالف تولید می‌کنند. کیفیت ANC، راحتی روی گوش و عمر باتری را هم‌زمان بررسی کنید.", "audio-headphones-desk.webp", "صدا"],
    ["خرید امن از فروشگاه اینترنتی", "گارانتی، مهلت بازگشت، مشخصات دقیق و امکان پرداخت هنگام تحویل را بررسی کنید و کد پیگیری سفارش را نگه دارید.", "hero-desk-topdown.webp", "خرید امن"]
  ];

  function guideView() {
    return ui.page(`
      ${ui.breadcrumbs([{ label: "A-Shop", href: "#/" }, { label: "راهنمای خرید" }])}
      <div class="guide-hero">
        <div><span class="eyebrow eyebrow-dark">${icon("bolt", "icon icon-sm")} مجله A-Shop</span>
          <h1>مجله و راهنمای خرید A-Shop</h1>
          <p>قبل از خرید، هوشمندانه‌تر انتخاب کنید؛ راهنماهای کوتاه و کاربردی برای کالای دیجیتال.</p></div>
        ${photo("hero-gadgets-minimal.webp", "مجله و راهنمای خرید A-Shop", "guide-hero-img")}
      </div>
      <div class="articles articles-guide">
        ${POSTS.map((p, i) => `<article class="article" data-reveal data-delay="${Math.min(i, 3)}">
          <div class="article-art">${photo(p[2], p[0])}</div>
          <div class="article-body"><span class="pill pill-brand">${p[3]}</span><h3>${p[0]}</h3><p>${p[1]}</p></div></article>`).join("")}
      </div>
      <div class="guide-cta panel">
        <div><h2>آماده خرید هستید؟</h2>
          <p>منتخب تخفیف‌های امروز را ببینید؛ پرداخت هنگام تحویل است.</p></div>
        <a class="btn btn-primary" href="#/catalog?discount=1">مشاهده پیشنهادهای شگفت‌انگیز ${icon("arrow", "icon icon-sm")}</a>
      </div>`);
  }

  A.views.guide = guideView;
})();
