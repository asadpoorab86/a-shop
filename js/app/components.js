/* A-Shop UI — shared components: header, footer, cards, rails, drawers, modals.
   Pure template functions; behavior lives in app/actions.js + main.js. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const { esc, faNum, money, percent } = A.utils;
  const { $, $$ } = A.dom;
  const S = A.state;
  const { visual, photo, CATEGORY_IMG } = A.visuals;
  const icon = A.icon;
  const CFG = window.ASHOP_CONFIG || {};

  const FREE_SHIP = CFG.freeShippingThreshold || 2000000;

  /* ------------------------------------------------ atoms */
  const stockLine = (p) => p.stock === 0
    ? '<span class="stock stock-out">ناموجود</span>'
    : p.stock <= 5 ? `<span class="stock stock-low">تنها ${faNum(p.stock)} عدد در انبار</span>`
    : '<span class="stock stock-ok">موجود در انبار</span>';

  const ratingLine = (p) =>
    `<span class="rating">${icon("star", "icon icon-star")}${faNum(p.rating)}<span class="rating-count">(${faNum(p.reviewsCount)})</span></span>`;

  const priceBlock = (p, size = "") => `
    <div class="price-block${size ? " price-" + size : ""}">
      <div class="price-old-row">${p.discount
        ? `<span class="discount">${percent(p.discount)}</span><span class="old-price">${faNum(p.oldPrice)}</span>` : ""}</div>
      <div class="price">${faNum(p.price)} <small>تومان</small></div>
    </div>`;

  const breadcrumbs = (items) =>
    `<nav class="breadcrumbs" aria-label="مسیر صفحه">${items.map((it, i) =>
      it.href ? `<a href="${it.href}">${esc(it.label)}</a>` : `<span class="crumb-here">${esc(it.label)}</span>`
    ).join(icon("chevron", "icon icon-xs crumb-sep"))}</nav>`;

  const emptyState = ({ ic = "search", title, text, actions = "" }) => `
    <div class="empty"><span class="empty-icon">${icon(ic)}</span>
      <h3>${esc(title)}</h3><p>${esc(text)}</p><div class="empty-actions">${actions}</div></div>`;

  const sectionHead = (title, sub, moreHref, moreLabel = "مشاهده همه") => `
    <div class="section-head"><div class="section-titles"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>
    ${moreHref ? `<a class="more" href="${moreHref}">${moreLabel} ${icon("arrow", "icon icon-sm")}</a>` : ""}</div>`;

  /* ------------------------------------------------ header */
  function header(active = "") {
    const name = S.profile?.display_name || S.user?.displayName || "";
    const userLabel = S.user ? (name || "حساب من") : "ورود | ثبت‌نام";
    const dark = A.dom.theme.effective() === "dark";
    const catCount = (id) => S.products.filter((p) => p.category === id).length;
    return `
    <header class="hdr" id="site-header">
      <div class="announce" role="status">
        <div class="container announce-in">
          <span class="announce-msg show">جشنواره کالای دیجیتال A-Shop؛ ارسال رایگان سفارش‌های بالای ${money(FREE_SHIP)}</span>
          <span class="announce-msg">پرداخت هنگام تحویل؛ بدون درگاه آنلاین، بدون ریسک</span>
          <span class="announce-msg">پشتیبانی پاسخ‌گو تا لحظه تحویل سفارش</span>
          <a class="announce-link" href="#/catalog?discount=1">مشاهده تخفیف‌ها ${icon("chevron", "icon icon-xs")}</a>
        </div>
      </div>
      <div class="container hdr-main">
        <button class="hdr-burger icon-btn" data-action="open-menu" aria-label="منو">${icon("menu")}</button>
        <a class="logo" href="#/" aria-label="A-Shop">
          <span class="logo-mark">${icon("bolt", "icon logo-bolt")}</span>
          <span class="logo-word"><span class="logo-text" dir="ltr"><b>A</b>-Shop</span>
          <span class="logo-sub">فروشگاه کالای دیجیتال</span></span>
        </a>
        <div class="search-wrap">
          <form class="search-box" id="search-form" role="search" autocomplete="off">
            ${icon("search")}
            <input id="search-input" autocomplete="off" placeholder="جستجوی کالا، برند یا مدل…" value="${esc(S.catalog.q)}" aria-label="جستجو در A-Shop">
            <kbd class="search-kbd" dir="ltr" title="میان‌بر جستجو">Ctrl K</kbd>
          </form>
          <div id="search-suggest"></div>
        </div>
        <div class="hdr-actions">
          <button class="icon-btn" data-action="toggle-theme" aria-label="تغییر حالت روشن و تاریک" title="حالت نمایش">${icon(dark ? "sun" : "moon")}</button>
          <a class="icon-btn hdr-fav" href="#/account/favorites" aria-label="علاقه‌مندی‌ها">${icon("heart")}
            ${S.favorites.length ? `<span class="badge">${faNum(S.favorites.length)}</span>` : ""}</a>
          <button class="icon-btn" data-action="open-cart" aria-label="سبد خرید">${icon("cart")}
            ${A.cart.count() ? `<span class="badge">${faNum(A.cart.count())}</span>` : ""}</button>
          <a class="btn btn-account" href="${S.user ? "#/account" : "#/auth"}">${icon("user")}<span>${esc(userLabel)}</span></a>
        </div>
      </div>
      <nav class="hdr-nav" aria-label="دسته‌بندی‌ها"><div class="container"><div class="nav-row">
        <div class="mega">
          <a class="nav-link strong ${active === "catalog" ? "active" : ""}" ${active === "catalog" ? 'aria-current="page"' : ""} href="#/catalog">${icon("grid")} دسته‌بندی کالاها ${icon("chevron", "icon nav-chev")}</a>
          <div class="mega-panel">
            <div class="mega-list">${S.categories.map((c) => `
              <a class="mega-item" href="#/catalog?cat=${c.id}">
                <span class="mega-thumb">${photo(CATEGORY_IMG[c.id] || "hero-gadgets-minimal.webp", c.name)}</span>
                <span class="mega-text"><b>${esc(c.name)}</b><small>${faNum(catCount(c.id))} محصول</small></span>
                ${icon("chevron", "icon mega-chev")}</a>`).join("")}</div>
            <a class="mega-feature" href="#/catalog?discount=1">
              ${photo("hero-gadgets-minimal.webp", "جشنواره کالای دیجیتال A-Shop")}
              <span class="mega-feature-copy"><small>جشنواره A-Shop</small><b>تا ۳۰٪ تخفیف روی منتخب کالای دیجیتال</b>
              <span class="mega-feature-cta">مشاهده پیشنهادها ${icon("arrow", "icon icon-sm")}</span></span></a>
          </div>
        </div>
        <a class="nav-link nav-hot" href="#/catalog?discount=1">${icon("flame", "icon icon-sm")} شگفت‌انگیزها</a>
        <a class="nav-link" href="#/catalog?sort=sold">پرفروش‌ترین‌ها</a>
        <a class="nav-link" href="#/catalog?sort=newest">جدیدترین‌ها</a>
        <a class="nav-link nav-extra" href="#/account/favorites">علاقه‌مندی‌ها</a>
        <a class="nav-link nav-extra" href="#/account/orders">پیگیری سفارش</a>
        <a class="nav-link nav-extra" href="#/guide">راهنمای خرید</a>
        ${A.feat.isAdmin() ? '<a class="nav-link nav-extra" href="#/admin">پنل مدیریت</a>' : ""}
        <span class="location">${icon("pin", "icon icon-sm")} ارسال به سراسر ایران</span>
      </div></div></nav>
    </header>`;
  }

  /* ------------------------------------------------ footer */
  const CREDITS = [
    ["Liam Dawe/GamingOnLinux", "https://commons.wikimedia.org/wiki/File:Steam_Deck_(front).jpg"],
    ["Benlisquare", "https://commons.wikimedia.org/wiki/File:GoPro_Hero_8_Black_and_Hero_11_Black.JPG"],
    ["Jedesto", "https://commons.wikimedia.org/wiki/File:DJI_Osmo_Pocket.jpg"],
    ["Mk2010", "https://commons.wikimedia.org/wiki/File:Charging_a_smartphone_with_a_USB_power_bank.jpg"],
    ["Dieter1968", "https://commons.wikimedia.org/wiki/File:USB_C_Hub.png"]
  ];

  function footer() {
    const status = S.backend === "online" ? ["online", "بک‌اند آریانت متصل است"]
      : S.backend === "checking" ? ["", "در حال بررسی اتصال بک‌اند"] : ["offline", "حالت نمایشی محلی فعال است"];
    return `
    <footer class="site-footer">
      <div class="container">
        <section class="trust">
          ${[["truck", "ارسال سریع", "به سراسر ایران"], ["shield", "ضمانت اصالت کالا", "گارانتی معتبر شرکتی"],
            ["refresh", "۷ روز مهلت بازگشت", "در صورت عدم استفاده"], ["card", "پرداخت هنگام تحویل", "بدون نیاز به درگاه آنلاین"],
            ["headset", "پشتیبانی پاسخ‌گو", "همراه شما تا تحویل"]].map((x) =>
            `<div class="trust-item"><span class="trust-icon">${icon(x[0])}</span><span><b>${x[1]}</b><small>${x[2]}</small></span></div>`).join("")}
        </section>
        <div class="footer-grid">
          <div class="footer-about">
            <a class="logo" href="#/"><span class="logo-mark">${icon("bolt", "icon logo-bolt")}</span>
              <span class="logo-text" dir="ltr"><b>A</b>-Shop</span></a>
            <p>فروشگاه اینترنتی کالای دیجیتال؛ موبایل، لپ‌تاپ، گیمینگ، دوربین و لوازم جانبی با گارانتی معتبر و پرداخت هنگام تحویل.</p>
            <p class="backend-status"><span class="status-dot ${status[0]}"></span>${status[1]}</p>
          </div>
          <div><h4>خرید از A-Shop</h4>${S.categories.slice(0, 5).map((c) => `<a href="#/catalog?cat=${c.id}">${esc(c.name)}</a>`).join("")}</div>
          <div><h4>خدمات مشتریان</h4><a href="#/account/orders">پیگیری سفارش</a><a href="#/cart">سبد خرید</a><a href="#/account/favorites">علاقه‌مندی‌ها</a><a href="#/auth">حساب کاربری</a></div>
          <div><h4>درباره پروژه</h4><a href="#/guide">راهنمای خرید</a><a href="#/admin">پنل مدیریت</a><span class="footer-note">پروژه دانشگاهی با بک‌اند واقعی و هزینه صفر</span></div>
        </div>
        <p class="image-credits">اعتبار تصاویر: عکس‌های محصول نمایشی‌اند؛ برخی از
          ${CREDITS.map((c) => `<a href="${c[1]}" target="_blank" rel="noopener" dir="ltr">${c[0]}</a>`).join("، ")}
          در ویکی‌مدیا کامنز با مجوز <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener" dir="ltr">CC BY-SA 4.0</a>
          و سایر تصاویر از Unsplash.</p>
        <div class="footer-bottom">
          <span>© A-Shop — تمامی حقوق محفوظ است.</span>
          <span>قیمت‌ها به تومان و مخصوص نمایش آموزشی پروژه‌اند.</span>
        </div>
      </div>
    </footer>
    ${mobileNav()}
    ${A.cart.compareBar()}`;
  }

  function mobileNav() {
    const hash = (location.hash || "#/");
    const isHome = hash === "#/" || hash === "" || hash === "#";
    const isCat = hash.startsWith("#/catalog");
    const isCart = hash.startsWith("#/cart") || hash.startsWith("#/checkout");
    const isAcc = hash.startsWith("#/account") || hash.startsWith("#/auth");
    return `
    <nav class="mobile-nav" aria-label="ناوبری اصلی">
      <a href="#/" class="${isHome ? "active" : ""}" ${isHome ? 'aria-current="page"' : ""}>${icon("home")}<span>خانه</span></a>
      <a href="#/catalog" class="${isCat ? "active" : ""}" ${isCat ? 'aria-current="page"' : ""}>${icon("grid")}<span>دسته‌بندی</span></a>
      <a href="#/catalog?discount=1">${icon("bolt")}<span>شگفت‌انگیز</span></a>
      <a href="#/cart" class="${isCart ? "active" : ""}" ${isCart ? 'aria-current="page"' : ""}>${icon("cart")}<span>سبد</span>
        ${A.cart.count() ? `<span class="badge">${faNum(A.cart.count())}</span>` : ""}</a>
      <a href="${S.user ? "#/account" : "#/auth"}" class="${isAcc ? "active" : ""}" ${isAcc ? 'aria-current="page"' : ""}>${icon("user")}<span>حساب من</span></a>
    </nav>
    <button class="to-top" data-action="scroll-top" aria-label="بازگشت به بالای صفحه">${icon("arrowUp")}</button>`;
  }

  /* page wrapper: header + main + footer in one call */
  function page(bodyHtml, opts = {}) {
    return `${header(opts.active)}<main class="container ${opts.mainClass || ""}">${bodyHtml}</main>${footer()}`;
  }

  /* ------------------------------------------------ product card */
  function productCard(p, opts = {}) {
    const fav = S.favorites.includes(p.id);
    const spec = (p.features && p.features[0]) || "";
    return `
    <article class="product-card${p.stock === 0 ? " is-out" : ""}" data-reveal${opts.rank ? "" : ""}>
      <div class="product-media">
        <a class="product-visual" href="#/product/${p.id}" aria-label="${esc(p.name)}">${visual(p)}</a>
        ${opts.rank ? `<span class="rank-badge">${faNum(opts.rank)}</span>` : ""}
        ${p.discount ? `<span class="off-badge">${percent(p.discount)}</span>` : ""}
        <button class="fav-btn ${fav ? "active" : ""}" data-action="toggle-fav" data-id="${p.id}"
          aria-label="${fav ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}">${icon("heart")}</button>
      </div>
      <div class="card-body">
        <div class="card-brand-row"><span class="card-brand" dir="ltr">${esc(p.brand)}</span>${ratingLine(p)}</div>
        <a class="product-name" href="#/product/${p.id}"><bdi>${esc(p.name)}</bdi></a>
        ${spec ? `<div class="card-spec"><bdi>${esc(spec)}</bdi></div>` : ""}
        <div class="product-meta">${stockLine(p)}</div>
        ${priceBlock(p)}
        <button class="btn btn-primary btn-block btn-add" data-action="add-cart" data-id="${p.id}" ${p.stock === 0 ? "disabled" : ""}>
          ${p.stock === 0 ? "ناموجود" : `${icon("cart", "icon icon-sm")} افزودن به سبد`}</button>
      </div>
    </article>`;
  }

  /* horizontal rail with RTL arrow controls */
  function rail({ title, sub, items, more, rank = false, cls = "" }) {
    const id = "rail-" + Math.random().toString(36).slice(2, 8);
    return `
    <section class="section" data-reveal>
      ${sectionHead(title, sub, more)}
      <div class="rail-wrap">
        <button class="rail-btn rail-start" data-action="rail-scroll" data-target="${id}" data-dir="1" aria-label="قبلی">${icon("chevronR", "icon icon-sm")}</button>
        <div class="rail ${cls}" id="${id}">${items.map((p, i) => productCard(p, { rank: rank ? i + 1 : 0 })).join("")}</div>
        <button class="rail-btn rail-end" data-action="rail-scroll" data-target="${id}" data-dir="-1" aria-label="بعدی">${icon("chevron", "icon icon-sm")}</button>
      </div>
    </section>`;
  }

  /* ------------------------------------------------ order summary (cart/checkout) */
  function summaryBox(buttonHtml) {
    const t = A.cart.totals();
    const progress = Math.min(100, Math.round((t.subtotal - t.discount) / FREE_SHIP * 100));
    const remaining = FREE_SHIP - (t.subtotal - t.discount);
    return `
    <aside class="panel summary-box"><h3>${icon("wallet", "icon icon-sm")} خلاصه سفارش</h3>
      <div class="summary-row"><span>قیمت کالاها (${faNum(A.cart.count())})</span><b>${money(t.subtotal)}</b></div>
      <div class="summary-row"><span>تخفیف کد</span><b class="summary-discount">${money(t.discount)}</b></div>
      <div class="summary-row"><span>هزینه ارسال</span><b>${t.shipping ? money(t.shipping) : "رایگان"}</b></div>
      ${t.subtotal ? `<div class="ship-progress">
        <div class="ship-progress-bar"><span style="width:${progress}%"></span></div>
        <small>${remaining > 0 ? `با ${money(remaining)} خرید بیشتر، ارسال رایگان می‌شود` : "ارسال سفارش شما رایگان است"}</small></div>` : ""}
      <div class="summary-row total"><span>مبلغ قابل پرداخت</span><span>${money(t.total)}</span></div>
      <p class="summary-note">${icon("info", "icon icon-sm")} پرداخت آنلاین نداریم؛ هنگام تحویل پرداخت کنید یا فروشگاه برای هماهنگی تماس می‌گیرد.</p>
      ${buttonHtml}
      <ul class="buy-trust">
        <li>${icon("shield", "icon icon-sm")} ضمانت اصالت کالا</li>
        <li>${icon("refresh", "icon icon-sm")} ۷ روز مهلت بازگشت</li>
      </ul></aside>`;
  }

  /* ------------------------------------------------ overlays */
  function modalCard(title, bodyHtml, opts = {}) {
    return `
    <div class="ovl-backdrop" data-action="close-overlay"></div>
    <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(typeof title === "string" ? title.replace(/<[^>]*>/g, "") : "")}">
      <div class="modal-card ${opts.wide ? "modal-card-wide" : ""}">
        <div class="modal-head"><h2>${title}</h2>
          <button class="icon-btn" data-action="close-overlay" aria-label="بستن">${icon("x")}</button></div>
        ${bodyHtml}
      </div>
    </div>`;
  }

  function cartDrawer() {
    const t = A.cart.totals();
    const FREE = FREE_SHIP;
    const progress = Math.min(100, Math.round((t.subtotal - t.discount) / FREE * 100));
    const remaining = FREE - (t.subtotal - t.discount);
    return `
    <div class="ovl-backdrop" data-action="close-overlay"></div>
    <aside class="drawer" role="dialog" aria-modal="true" aria-label="سبد خرید">
      <div class="drawer-head"><b>${icon("cart")} سبد خرید <span class="drawer-count">${faNum(A.cart.count())} کالا</span></b>
        <button class="icon-btn" data-action="close-overlay" aria-label="بستن">${icon("x")}</button></div>
      <div class="drawer-body">
        ${t.subtotal ? `<div class="drawer-ship">
          <div class="ship-progress-bar"><span style="width:${progress}%"></span></div>
          <small>${remaining > 0 ? `با ${money(remaining)} خرید بیشتر، ارسال رایگان می‌شود` : "ارسال سفارش شما رایگان شد 🎉"}</small></div>` : ""}
        ${S.cart.length ? S.cart.map((i) => {
          const p = A.cart.byId(i.id); if (!p) return "";
          return `<div class="drawer-item">
            <a class="drawer-thumb" href="#/product/${p.id}" data-action="close-overlay">${visual(p)}</a>
            <span class="drawer-item-info">
              <a href="#/product/${p.id}" data-action="close-overlay"><bdi>${esc(p.name)}</bdi></a>
              <small>${faNum(i.qty)} × ${money(p.price)}</small>
              <span class="qty qty-sm">
                <button data-action="qty" data-id="${p.id}" data-variant="${esc(i.variant)}" data-delta="1" aria-label="افزایش">${icon("plus", "icon icon-xs")}</button>
                <span>${faNum(i.qty)}</span>
                <button data-action="qty" data-id="${p.id}" data-variant="${esc(i.variant)}" data-delta="-1" aria-label="کاهش">${icon("minus", "icon icon-xs")}</button>
              </span>
            </span>
            <div class="drawer-item-side"><b>${money(p.price * i.qty)}</b>
              <button class="link-btn" data-action="remove-cart" data-id="${p.id}" data-variant="${esc(i.variant)}">${icon("trash", "icon icon-xs")} حذف</button></div>
          </div>`;
        }).join("")
        : `<div class="empty empty-inline">${emptyState({ ic: "cart", title: "سبد خرید خالی است", text: "هنوز کالایی به سبد اضافه نکرده‌اید.", actions: `<a class="btn btn-primary" href="#/catalog?discount=1" data-action="close-overlay">مشاهده تخفیف‌ها</a>` })}</div>`}
      </div>
      <div class="drawer-foot">
        <div class="summary-row total"><span>مبلغ قابل پرداخت</span><span>${money(t.total)}</span></div>
        <a class="btn btn-primary btn-block btn-buy" href="#/checkout" data-action="close-overlay">ثبت سفارش</a>
        <a class="btn btn-block drawer-view" href="#/cart" data-action="close-overlay">مشاهده سبد</a>
      </div>
    </aside>`;
  }

  function menuDrawer() {
    const user = S.user;
    return `
    <div class="ovl-backdrop" data-action="close-overlay"></div>
    <aside class="drawer drawer-menu" role="dialog" aria-modal="true" aria-label="منو">
      <div class="drawer-head"><b>${icon("menu")} منوی A-Shop</b>
        <button class="icon-btn" data-action="close-overlay" aria-label="بستن">${icon("x")}</button></div>
      <div class="drawer-body">
        ${user ? `<div class="menu-user"><span class="avatar">${esc(String(user.displayName || "ک").trim().charAt(0))}</span>
          <span><b>${esc(user.displayName || "کاربر A-Shop")}</b><small dir="ltr">${esc(user.email || user.phone || "")}</small></span></div>` : ""}
        <div class="menu-grid">${S.categories.map((c) => `
          <a class="menu-cat" href="#/catalog?cat=${c.id}" data-action="close-overlay">
            <span class="menu-cat-thumb">${photo(CATEGORY_IMG[c.id] || "hero-gadgets-minimal.webp", c.name)}</span>
            <span><b>${esc(c.name)}</b><small>${faNum(S.products.filter((p) => p.category === c.id).length)} محصول</small></span></a>`).join("")}
        </div>
        <nav class="menu-links">
          <a href="#/catalog?discount=1" data-action="close-overlay">${icon("flame")} شگفت‌انگیزها</a>
          <a href="#/catalog?sort=sold" data-action="close-overlay">${icon("crown")} پرفروش‌ترین‌ها</a>
          <a href="#/account/orders" data-action="close-overlay">${icon("package")} پیگیری سفارش</a>
          <a href="#/guide" data-action="close-overlay">${icon("comment")} راهنمای خرید</a>
          ${A.feat.isAdmin() ? `<a href="#/admin" data-action="close-overlay">${icon("sliders")} پنل مدیریت</a>` : ""}
        </nav>
      </div>
      <div class="drawer-foot">
        ${user ? `<button class="btn btn-block" data-action="logout">${icon("logout")} خروج از حساب</button>`
          : `<a class="btn btn-primary btn-block" href="#/auth" data-action="close-overlay">${icon("user")} ورود | ثبت‌نام</a>`}
      </div>
    </aside>`;
  }

  function lightbox(p, index) {
    const total = 4;
    return `
    <div class="ovl-backdrop ovl-backdrop-dark" data-action="close-overlay"></div>
    <div class="lightbox" role="dialog" aria-modal="true" aria-label="گالری تصاویر محصول">
      <button class="icon-btn lightbox-close" data-action="close-overlay" aria-label="بستن">${icon("x")}</button>
      <button class="rail-btn lightbox-nav" data-action="lightbox-nav" data-dir="-1" aria-label="تصویر قبلی">${icon("chevronR")}</button>
      <figure class="lightbox-stage">${visual(p, index)}</figure>
      <button class="rail-btn lightbox-nav" data-action="lightbox-nav" data-dir="1" aria-label="تصویر بعدی">${icon("chevron")}</button>
      <div class="lightbox-dots">${Array.from({ length: total }, (_, i) =>
        `<button class="${i === index ? "active" : ""}" data-action="lightbox-goto" data-index="${i}" aria-label="تصویر ${faNum(i + 1)}"></button>`).join("")}</div>
    </div>`;
  }

  function compareModal(items) {
    const rows = [["قیمت", (p) => money(p.price)], ["امتیاز", (p) => faNum(p.rating)], ["موجودی", (p) => faNum(p.stock)],
      ["گارانتی", (p) => p.warranty], ["ویژگی شاخص", (p) => p.features[0] || ""]];
    return modalCard(`${icon("scale")} مقایسه کالاها`, `
      <div class="table-wrap"><table class="data-table compare-table"><thead><tr><th>ویژگی</th>${items.map((p) => `
        <th><span class="compare-head"><span class="compare-thumb">${visual(p)}</span>
          <a href="#/product/${p.id}" data-action="close-overlay"><bdi>${esc(p.name)}</bdi></a></span></th>`).join("")}</tr></thead>
        <tbody>${rows.map((r) => `<tr><th>${r[0]}</th>${items.map((p) => `<td>${esc(r[1](p))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`, { wide: true });
  }

  function reviewModal(productId) {
    return modalCard(`${icon("star")} ثبت دیدگاه`, `
      <form id="review-form" data-id="${esc(productId)}">
        <label class="field"><span>امتیاز</span>
          <select class="input" name="rating"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label>
        <label class="field field-gap"><span>عنوان</span><input class="input" name="title" required></label>
        <label class="field field-gap"><span>متن دیدگاه</span><textarea class="input" name="body" required rows="4"></textarea></label>
        <div class="modal-actions"><button class="btn btn-primary modal-action-main">ثبت دیدگاه</button>
          <button class="btn" type="button" data-action="close-overlay">انصراف</button></div>
      </form>`);
  }

  function productFormModal(p) {
    const isNew = !p;
    p = p || { id: "", name: "", brand: "", category: "mobile", price: 1000000, oldPrice: 1000000, discount: 0, stock: 10, rating: 4.5 };
    return modalCard(isNew ? `${icon("plus")} افزودن محصول` : `${icon("sliders")} ویرایش محصول`, `
      <form id="admin-product-form" data-id="${esc(p.id)}">
        <div class="form-grid">
          <label class="field full"><span>نام محصول</span><input class="input" name="name" required value="${esc(p.name)}"></label>
          <label class="field"><span>برند</span><input class="input" name="brand" required value="${esc(p.brand)}"></label>
          <label class="field"><span>دسته</span><select class="input" name="category">
            ${S.categories.map((c) => `<option value="${c.id}" ${p.category === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
          <label class="field"><span>قیمت (تومان)</span><input class="input" name="price" type="number" min="0" required value="${p.price}"></label>
          <label class="field"><span>قیمت قبل از تخفیف</span><input class="input" name="oldPrice" type="number" min="0" value="${p.oldPrice}"></label>
          <label class="field"><span>موجودی</span><input class="input" name="stock" type="number" min="0" required value="${p.stock}"></label>
          <label class="field"><span>امتیاز</span><input class="input" name="rating" type="number" min="0" max="5" step="0.1" value="${p.rating}"></label>
        </div>
        <div class="modal-actions"><button class="btn btn-primary modal-action-main">ذخیره محصول</button>
          <button class="btn" type="button" data-action="close-overlay">انصراف</button></div>
      </form>`);
  }

  /* hero slide switcher (DOM-level, no full re-render) */
  function showSlide(i) {
    S.heroIndex = i;
    $$(".hero-slide").forEach((s, j) => { try { s.classList.toggle("active", j === i); } catch (_) {} });
    $$(".hero-dots button").forEach((d, j) => { try { d.classList.toggle("active", j === i); } catch (_) {} });
  }

  A.ui = {
    header, footer, mobileNav, page, productCard, rail, sectionHead, summaryBox,
    stockLine, ratingLine, priceBlock, breadcrumbs, emptyState, modalCard,
    cartDrawer, menuDrawer, lightbox, compareModal, reviewModal, productFormModal,
    showSlide, FREE_SHIP
  };
})();
