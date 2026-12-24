/* A-Shop view — product: gallery + lightbox, options, buy box, specs,
   reviews with rating distribution, Q&A, related rail, sticky mobile buy. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const { esc, faNum, money, percent } = A.utils;
  const S = A.state;
  const { visual, photo } = A.visuals;
  const icon = A.icon;
  const ui = A.ui;

  const COLOR_DOT = { "مشکی": "#1c1e24", "سفید": "#ffffff", "نقره‌ای": "#c9ccd4", "آبی": "#3b6fd4",
    "طوسی": "#8a8f98", "تیتانیوم": "#b8a894", "سبز": "#3d9970", "قرمز": "#c8102e", "طلایی": "#d4af37" };

  function reviewsFor(p) {
    return (S.remoteReviews && S.remoteReviews[p.id]) || window.ASHOP_DATA.reviews.filter((r) => r.productId === p.id);
  }

  function distribution(reviews) {
    const buckets = [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r) => +r.rating === n).length }));
    const total = reviews.length || 1;
    return buckets.map((b) => ({ ...b, pct: Math.round(b.c / total * 100) }));
  }

  function starsRow(rating) {
    const full = Math.round(+rating);
    return `<span class="stars" aria-label="امتیاز ${faNum(rating)} از ۵" dir="ltr">${"★".repeat(full)}${"☆".repeat(5 - full)}</span>`;
  }

  function productView(_params, vars) {
    const p = A.cart.byId(vars.id);
    if (!p) {
      return ui.page(`<div class="panel empty-page">${ui.emptyState({
        ic: "search", title: "محصول پیدا نشد", text: "این کالا شاید حذف شده باشد؛ از کاتالوگ ادامه دهید.",
        actions: `<a class="btn btn-primary" href="#/catalog">بازگشت به فروشگاه</a>`
      })}</div>`);
    }
    if (!S.selectedVariant) S.selectedVariant = p.variants[0] || "";
    if (!S.selectedColor) S.selectedColor = p.colors[0] || "";
    const related = S.products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 10);
    const reviews = reviewsFor(p);
    const fav = S.favorites.includes(p.id), inCompare = S.compare.includes(p.id);
    const avg = reviews.length ? Math.round(reviews.reduce((s, r) => s + (+r.rating || 0), 0) / reviews.length * 10) / 10 : p.rating;
    const dist = distribution(reviews);

    const body = `
      ${ui.breadcrumbs([{ label: "A-Shop", href: "#/" }, { label: p.categoryName, href: "#/catalog?cat=" + p.category }, { label: p.name }])}
      <div class="product-layout">
        <section class="panel gallery-panel">
          <div class="gallery-main" id="gallery-main">${visual(p, S.galleryIndex)}
            ${p.discount ? `<span class="gallery-badge">${percent(p.discount)} تخفیف</span>` : ""}
            <button class="gallery-zoom" data-action="open-lightbox" aria-label="نمایش بزرگ‌تر تصویر">${icon("zoom")}</button>
          </div>
          <div class="thumbs">${[0, 1, 2, 3].map((i) => `
            <button class="thumb ${i === S.galleryIndex ? "active" : ""}" data-action="gallery" data-index="${i}" aria-label="تصویر ${faNum(i + 1)}">${visual(p, i)}</button>`).join("")}</div>
          <div class="chip-row gallery-actions">
            <button class="chip ${fav ? "active" : ""}" data-action="toggle-fav" data-id="${p.id}">${icon("heart", "icon icon-sm")} علاقه‌مندی</button>
            <button class="chip ${inCompare ? "active" : ""}" data-action="toggle-compare" data-id="${p.id}">${icon("scale", "icon icon-sm")} مقایسه</button>
            <button class="chip" data-action="share" data-id="${p.id}">${icon("share", "icon icon-sm")} اشتراک‌گذاری</button>
          </div>
        </section>

        <section class="panel info-panel">
          <div class="info-top"><span class="pill pill-brand" dir="ltr">${esc(p.brand)}</span>
            <span class="pill pill-neutral">کد کالا <bdi>${esc(p.sku)}</bdi></span>
            <span class="pill pill-neutral">${esc(p.categoryName)}</span></div>
          <h1 class="product-title"><bdi>${esc(p.name)}</bdi></h1>
          <div class="product-meta info-meta">
            <span class="rating rating-pill">${icon("star", "icon icon-star")} ${faNum(p.rating)}</span>
            <span>${faNum(p.reviewsCount)} دیدگاه</span><span class="meta-dot"></span>
            <span>${faNum(p.sold)} فروش</span><span class="meta-dot"></span>
            <span class="${p.stock > 0 ? "stock-ok" : "stock-out"}">${p.stock > 0 ? "موجود در انبار A-Shop" : "ناموجود"}</span>
          </div>
          <div class="info-divider"></div>
          ${p.colors.length ? `<h4 class="option-title">رنگ: <b>${esc(S.selectedColor)}</b></h4>
          <div class="chip-row">${p.colors.map((c) => `
            <button class="chip chip-color ${c === S.selectedColor ? "active" : ""}" data-action="color" data-value="${esc(c)}">
              <span class="color-dot" style="background:${COLOR_DOT[c] || "#d7dce4"}"></span>${esc(c)}</button>`).join("")}</div>` : ""}
          ${p.variants.length ? `<h4 class="option-title">نسخه</h4>
          <div class="chip-row">${p.variants.map((v) => `
            <button class="chip chip-variant ${v === S.selectedVariant ? "active" : ""}" data-action="variant" data-value="${esc(v)}">
              ${v === S.selectedVariant ? icon("check", "icon icon-sm") : ""}<bdi>${esc(v)}</bdi></button>`).join("")}</div>` : ""}
          <h4 class="option-title">ویژگی‌های اصلی</h4>
          <ul class="feature-list">${p.features.map((f) => `<li>${icon("check", "icon icon-sm")}<span><bdi>${esc(f)}</bdi></span></li>`).join("")}</ul>
          <p class="product-desc">${esc(p.description)}</p>
        </section>

        <aside class="panel seller-box">
          <div class="seller-head"><span class="seller-icon">${icon("store")}</span>
            <span><small>فروشنده</small><b>${esc(p.seller)}</b></span>
            <span class="pill green seller-verified">${icon("shield", "icon icon-xs")} تأییدشده</span></div>
          <div class="buy-row"><span>${icon("shield", "icon icon-sm")} گارانتی</span><b>${esc(p.warranty)}</b></div>
          <div class="buy-row"><span>${icon("box", "icon icon-sm")} موجودی</span>
            <b class="${p.stock <= 5 && p.stock > 0 ? "stock-low" : ""}">${p.stock > 0 ? faNum(p.stock) + " عدد" : "ناموجود"}</b></div>
          <div class="buy-row"><span>${icon("truck", "icon icon-sm")} ارسال</span><b>سریع به سراسر ایران</b></div>
          <div class="buy-row"><span>${icon("wallet", "icon icon-sm")} پرداخت</span><b>هنگام تحویل یا تماس فروشگاه</b></div>
          <div class="buy-price">
            ${p.discount ? `<div class="price-old-row"><span class="discount">${percent(p.discount)}</span><span class="old-price">${faNum(p.oldPrice)}</span></div>` : ""}
            <div class="price price-lg">${faNum(p.price)} <small>تومان</small></div>
          </div>
          <button class="btn btn-primary btn-block btn-buy" data-action="add-cart" data-id="${p.id}" ${p.stock === 0 ? "disabled" : ""}>
            ${p.stock === 0 ? "ناموجود" : `${icon("cart", "icon icon-sm")} افزودن به سبد خرید`}</button>
          <a class="btn btn-block btn-view-cart" href="#/cart">مشاهده سبد خرید</a>
          <ul class="buy-trust">
            <li>${icon("shield", "icon icon-sm")} ضمانت اصالت و سلامت فیزیکی کالا</li>
            <li>${icon("refresh", "icon icon-sm")} ۷ روز مهلت بازگشت در صورت عدم استفاده</li>
            <li>${icon("card", "icon icon-sm")} پرداخت هنگام تحویل، بدون درگاه آنلاین</li>
          </ul>
        </aside>
      </div>

      <section class="panel content-panel"><h2>مشخصات فنی</h2>
        <table class="spec-table">${Object.entries(p.specs).map(([k, v]) =>
          `<tr><th>${esc(k)}</th><td><bdi>${esc(v)}</bdi></td></tr>`).join("")}</table>
      </section>

      <section class="panel content-panel">
        <div class="section-head"><div class="section-titles"><h2>دیدگاه کاربران</h2>
          <p>${reviews.length ? `میانگین امتیاز ${faNum(avg)} از ۵ بر اساس ${faNum(reviews.length)} دیدگاه` : "هنوز دیدگاهی برای این کالا ثبت نشده است"}</p></div>
          <button class="btn btn-sm btn-head-action" data-action="write-review" data-id="${p.id}">${icon("plus", "icon icon-sm")} ثبت دیدگاه</button></div>
        ${reviews.length ? `<div class="review-layout">
          <div class="rating-summary">
            <b class="rating-avg">${faNum(avg)}</b>
            ${starsRow(avg)}
            <small>از ${faNum(reviews.length)} دیدگاه</small>
            <div class="rating-bars">${dist.map((d) => `
              <div class="rating-bar-row"><span class="rating-bar-n">${faNum(d.n)}★</span>
              <div class="rating-bar"><span style="width:${d.pct}%"></span></div>
              <span class="rating-bar-c">${faNum(d.c)}</span></div>`).join("")}</div>
          </div>
          <div class="review-list">${reviews.map((r) => `
            <article class="review">
              <div class="review-head"><span class="avatar">${esc(String(r.displayName || r.display_name || "ک").trim().charAt(0))}</span>
                <span class="review-who"><b>${esc(r.displayName || r.display_name || "کاربر A-Shop")}</b>
                ${r.verified ? `<small class="verified">${icon("check", "icon icon-xs")} خریدار تأییدشده</small>` : ""}</span>
                ${starsRow(r.rating)}</div>
              <b class="review-title">${esc(r.title || "دیدگاه کاربر")}</b>
              <p>${esc(r.body || "")}</p>
              <small class="review-helpful">${faNum(r.helpful || 0)} نفر این دیدگاه را مفید دانستند</small>
            </article>`).join("")}</div>
        </div>`
        : `<div class="empty empty-inline">${ui.emptyState({ ic: "star", title: "اولین دیدگاه را شما بنویسید", text: "تجربه‌تان به خریداران بعدی کمک می‌کند." })}</div>`}
        <div class="qa-box"><h3>${icon("question", "icon icon-sm")} پرسش و پاسخ</h3>
          <p>سؤال خود را ثبت کنید؛ پاسخ فروشنده پس از بررسی نمایش داده می‌شود.</p>
          <form id="question-form" data-id="${p.id}" class="inline-form">
            <input class="input" name="question" required placeholder="سؤال شما درباره این کالا" aria-label="سؤال شما">
            <button class="btn">ثبت پرسش</button></form></div>
      </section>

      ${ui.rail({ title: `${icon("grid", "icon")} کالاهای مرتبط`, sub: "محصولات مشابه در همین دسته", items: related, more: "#/catalog?cat=" + p.category })}
    `;

    return ui.page(body, { mainClass: "product-page" })
      + `<div class="sticky-buy"><div class="sticky-buy-price"><b>${faNum(p.price)} تومان</b>
          <span class="${p.stock > 0 ? "stock-ok" : "stock-out"}">${p.stock > 0 ? "موجود در انبار" : "ناموجود"}</span></div>
          <button class="btn btn-primary" data-action="add-cart" data-id="${p.id}" ${p.stock === 0 ? "disabled" : ""}>افزودن به سبد</button></div>`;
  }

  A.views.product = productView;
  A.productReviews = reviewsFor;
})();
