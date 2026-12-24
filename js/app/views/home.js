/* A-Shop view — home: hero slider, trust strip, amazing deals with countdown,
   categories bento, banners, ranked best-sellers, stats band, brands, rails. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const { esc, faNum, money, percent } = A.utils;
  const S = A.state;
  const { visual, photo } = A.visuals;
  const icon = A.icon;
  const ui = A.ui;

  const SLIDES = [
    ["جشنواره کالای دیجیتال", "تا ۳۰٪ تخفیف روی موبایل، هدفون و لوازم جانبی منتخب", "#/catalog?discount=1", "hero-gadgets-minimal.webp"],
    ["پرچم‌داران جدید رسیدند", "آیفون، گلکسی و شیائومی با گارانتی معتبر و پرداخت هنگام تحویل", "#/catalog?cat=mobile", "hero-flatlay.webp"],
    ["دنیای گیمینگ A-Shop", "کنسول، دسته و تجهیزات حرفه‌ای برای بازی بدون وقفه", "#/catalog?cat=gaming", "hero-desk-topdown.webp"]
  ];
  const ARTICLES = [
    ["راهنمای خرید گوشی در ۲۰۲۶", "دوربین، باتری یا قدرت پردازش؟ اولویت‌ها را درست بچینید.", "mobile-phone-minimal.webp"],
    ["لپ‌تاپ دانشجویی یا گیمینگ؟", "تفاوت‌های مهمی که قبل از پرداخت باید بدانید.", "laptop-ultrabook-window.webp"],
    ["هدفون حذف نویز چطور کار می‌کند؟", "ANC، باتری و کیفیت صدا به زبان ساده.", "audio-earbuds-cases.webp"]
  ];

  function homeView() {
    const amazing = S.products.filter((p) => p.amazing).sort((a, b) => b.discount - a.discount).slice(0, 14);
    const best = [...S.products].sort((a, b) => b.sold - a.sold).slice(0, 14);
    const newest = [...S.products].slice(-14).reverse();
    const recommended = [...S.products].sort((a, b) => b.rating * b.reviewsCount - a.rating * a.reviewsCount).slice(0, 14);
    const brandCount = new Set(S.products.map((p) => p.brandId)).size;

    return ui.page(`
      <section class="hero" data-reveal><div class="hero-grid">
        <div class="hero-slider" id="hero-slider">
          ${SLIDES.map((s, i) => `
          <div class="hero-slide ${i === 0 ? "active" : ""}" data-slide="${i}">
            <img class="hero-img" src="${A.visuals.imgSrc(s[3])}" alt="" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" onerror="this.remove()">
            <div class="hero-copy"><span class="eyebrow">${icon("bolt", "icon icon-sm")} جشنواره A-Shop</span>
              <h1>${s[0]}</h1><p>${s[1]}</p>
              <a class="btn btn-primary btn-hero" href="${s[2]}">همین حالا خرید کنید ${icon("arrow", "icon icon-sm")}</a></div>
          </div>`).join("")}
          <button class="rail-btn hero-arrow hero-arrow-start" data-action="hero-goto" data-dir="-1" aria-label="اسلاید قبلی">${icon("chevronR")}</button>
          <button class="rail-btn hero-arrow hero-arrow-end" data-action="hero-goto" data-dir="1" aria-label="اسلاید بعدی">${icon("chevron")}</button>
          <div class="hero-dots">${SLIDES.map((_, i) =>
            `<button data-action="hero-goto" data-index="${i}" class="${i === 0 ? "active" : ""}" aria-label="اسلاید ${faNum(i + 1)}"></button>`).join("")}</div>
        </div>
        <div class="hero-side">
          <a class="promo-card" href="#/catalog?cat=audio" data-reveal>${photo("audio-headphones-desk.webp", "هدفون و اسپیکر")}
            <span class="promo-copy"><h3>صدای حرفه‌ای</h3><p>هدفون و اسپیکر برندهای برتر</p>
            <span class="promo-cta">خرید کنید ${icon("arrow", "icon icon-sm")}</span></span></a>
          <a class="promo-card" href="#/catalog?cat=watch" data-reveal data-delay="1">${photo("watch-wrist-white.webp", "ساعت هوشمند")}
            <span class="promo-copy"><h3>ساعت هوشمند</h3><p>سلامتی و اعلان‌ها روی مچ شما</p>
            <span class="promo-cta">خرید کنید ${icon("arrow", "icon icon-sm")}</span></span></a>
        </div>
      </div></section>

      <section class="trust-strip" data-reveal>
        ${[["truck", "ارسال سریع به سراسر ایران"], ["shield", "ضمانت اصالت کالا"], ["refresh", "۷ روز مهلت بازگشت"],
          ["card", "پرداخت هنگام تحویل"], ["headset", "پشتیبانی پاسخ‌گو"]].map((x) =>
          `<div class="trust-strip-item">${icon(x[0])}<span>${x[1]}</span></div>`).join("")}
      </section>

      <section class="section amazing" data-reveal>
        <div class="section-head amazing-head">
          <div class="section-titles"><h2>${icon("bolt")} پیشنهاد شگفت‌انگیز</h2><p>منتخب تخفیف‌های امروز A-Shop</p></div>
          <div class="amazing-side">
            <span class="countdown-label">${icon("clock", "icon icon-sm")} پایان پیشنهاد امروز</span>
            <div class="countdown" id="countdown" aria-label="شمارش معکوس"><span>۰۰</span>:<span>۰۰</span>:<span>۰۰</span></div>
            <a class="more more-light" href="#/catalog?discount=1">مشاهده همه ${icon("arrow", "icon icon-sm")}</a>
          </div>
        </div>
        <div class="rail-wrap">
          <button class="rail-btn rail-start" data-action="rail-scroll" data-target="rail-amazing" data-dir="1" aria-label="قبلی">${icon("chevronR", "icon icon-sm")}</button>
          <div class="rail rail-amazing" id="rail-amazing">${amazing.map((p) => ui.productCard(p)).join("")}</div>
          <button class="rail-btn rail-end" data-action="rail-scroll" data-target="rail-amazing" data-dir="-1" aria-label="بعدی">${icon("chevron", "icon icon-sm")}</button>
        </div>
      </section>

      <section class="section" data-reveal>
        ${ui.sectionHead("دسته‌بندی‌های A-Shop", "هرچه برای دنیای دیجیتال لازم دارید", "#/catalog")}
        <div class="cat-bento">${S.categories.map((c, i) => `
          <a class="cat-tile${i === 0 ? " cat-wide" : ""}" href="#/catalog?cat=${c.id}" data-reveal data-delay="${Math.min(i, 4)}">
            ${photo(A.visuals.CATEGORY_IMG[c.id] || "hero-gadgets-minimal.webp", c.name)}
            <span class="cat-copy"><b>${esc(c.name)}</b>
            <small>${faNum(S.products.filter((p) => p.category === c.id).length)} محصول</small></span></a>`).join("")}
        </div>
      </section>

      <section class="section banner-grid" data-reveal>
        ${[["موبایل و تبلت", "جدیدترین پرچم‌داران", "#/catalog?cat=mobile", "mobile-iphone-back.webp"],
          ["لپ‌تاپ گیمینگ", "قدرت برای بازی و خلق", "#/catalog?cat=laptop", "laptop-rgb.webp"],
          ["دوربین حرفه‌ای", "ثبت لحظه‌ها با جزئیات", "#/catalog?cat=camera", "camera-sony-dark.webp"],
          ["لوازم جانبی", "کامل‌کننده تجربه دیجیتال", "#/catalog?cat=accessory", "accessory-magsafe.webp"]].map((b, i) =>
          `<a class="mini-banner" href="${b[2]}" data-reveal data-delay="${i}">${photo(b[3], b[0])}
            <span class="mini-banner-copy"><h3>${b[0]}</h3><p>${b[1]}</p></span></a>`).join("")}
      </section>

      ${ui.rail({ title: `${icon("crown", "icon")} پرفروش‌ترین‌ها`, sub: "انتخاب خریداران A-Shop", items: best, more: "#/catalog?sort=sold", rank: true })}

      <section class="section stats-band" data-reveal>
        <div class="stats-grid">
          <div class="stat-cell"><b class="stat-num" data-count="${S.products.length}">۰</b><span>محصول اصل</span></div>
          <div class="stat-cell"><b class="stat-num" data-count="${brandCount}">۰</b><span>برند معتبر</span></div>
          <div class="stat-cell"><b class="stat-num" data-count="${S.categories.length}">۰</b><span>دسته‌بندی</span></div>
          <div class="stat-cell"><b class="stat-num" data-count="24" data-suffix="٫۷">۰</b><span>پشتیبانی</span></div>
        </div>
      </section>

      <section class="section" data-reveal>
        ${ui.sectionHead("برندهای محبوب", "کالای اصل از برندهای معتبر جهانی", "#/catalog")}
        <div class="brands">${S.brands.slice(0, 16).map((b) =>
          `<a class="brand-cell" href="#/catalog?brand=${b.id}"><span dir="ltr">${esc(b.name)}</span></a>`).join("")}</div>
      </section>

      ${ui.rail({ title: `${icon("sparkle", "icon")} جدیدترین محصولات`, sub: "تازه‌ترین کالاهای فروشگاه", items: newest, more: "#/catalog?sort=newest" })}
      ${ui.rail({ title: `${icon("heart", "icon")} پیشنهاد A-Shop برای شما`, sub: "بر اساس امتیاز و محبوبیت کاربران", items: recommended })}

      <section class="section" data-reveal>
        ${ui.sectionHead("راهنمای خرید", "قبل از خرید، هوشمندانه‌تر انتخاب کنید", "#/guide", "همه مقاله‌ها")}
        <div class="articles">${ARTICLES.map((a, i) => `
          <a class="article" href="#/guide" data-reveal data-delay="${i}">
            <div class="article-art">${photo(a[2], a[0])}</div>
            <div class="article-body"><h3>${a[0]}</h3><p>${a[1]}</p>
            <span class="article-more">ادامه مطلب ${icon("arrow", "icon icon-sm")}</span></div></a>`).join("")}
        </div>
      </section>
    `, { active: "home" });
  }

  A.views.home = homeView;
})();
