/* A-Shop SPA — vanilla JS, hash routing, Arianet BaaS + local fallback. */
(function () {
  "use strict";
  const DATA = window.ASHOP_DATA;
  const API = window.AShopAPI;
  const CFG = window.ASHOP_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const faNum = (n) => Number(n || 0).toLocaleString("fa-IR");
  const money = (n) => faNum(n) + " تومان";
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (_) { return d; } },
    set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  };

  const state = {
    products: store.get("ashop_local_catalog", null) || structuredClone(DATA.products),
    categories: DATA.categories, brands: DATA.brands, coupons: DATA.coupons,
    backend: "checking", // checking | online | fallback
    user: null, profile: null, demoUser: store.get("ashop_demo_user", null),
    cart: store.get("ashop_cart", []), favorites: store.get("ashop_favorites", []),
    compare: store.get("ashop_compare", []), orders: store.get("ashop_orders", []),
    addresses: store.get("ashop_addresses", []), coupon: store.get("ashop_coupon", null),
    heroIndex: 0, galleryIndex: 0, selectedVariant: "", selectedColor: "",
    catalog: { q: "", cat: "", brands: [], min: "", max: "", stock: false, discount: false, rating: 0, sort: "popular" }
  };
  if (state.demoUser) state.user = state.demoUser;


  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    cart: '<circle cx="9" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/><path d="M3 3h2l2.4 12.2a1.5 1.5 0 0 0 1.5 1.2h7.9a1.5 1.5 0 0 0 1.5-1.2L20 7H6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/>',
    heart: '<path d="M12 20.5S3.5 15.5 3.5 9.3A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 8.5 3.3c0 6.2-8.5 11.2-8.5 11.2Z"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    bolt: '<path d="M13 2 4 14h6l-1 8 9-12h-6Z"/>',
    shield: '<path d="M12 3 5 5.5v5c0 4.8 3 8.4 7 10 4-1.6 7-5.2 7-10v-5Z"/><path d="m9 12 2 2 4-4"/>',
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5"/>',
    headset: '<path d="M4 13a8 8 0 0 1 16 0"/><rect x="3" y="13" width="4" height="7" rx="2"/><rect x="17" y="13" width="4" height="7" rx="2"/><path d="M19 20a3 3 0 0 1-3 2h-3"/>',
    pin: '<path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
    scale: '<path d="M12 3v18M5 21h14M12 6 6 6l-2.5 6a3.5 3.5 0 0 0 5 0L6 6m12 0-2.5 6a3.5 3.5 0 0 0 5 0L18 6"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
    x: '<path d="M5 5l14 14M19 5 5 19"/>',
    check: '<path d="m4 12.5 5 5L20 6.5"/>',
    box: '<path d="m12 3 9 5v8l-9 5-9-5V8Z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    card: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.7l-5.4 2.9 1.1-6L3.2 9.4l6.1-.8Z"/>',
    chevron: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
    arrow: '<path d="M20 12H5m6-7-7 7 7 7"/>',
    tag: '<path d="M3.5 12.5v-9h9L21 12l-8.5 8.5Z"/><circle cx="8" cy="8" r="1.6"/>',
    store: '<path d="M4 9.5 5.6 4h12.8L20 9.5a3.4 3.4 0 0 1-6.7.8 3.4 3.4 0 0 1-6.6 0A3.4 3.4 0 0 1 4 9.5Z"/><path d="M5.5 13.5V20h13v-6.5M9.5 20v-4.5h5V20"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16.5 15h.01"/>',
    flame: '<path d="M12 3c.8 3.2-1 4.9-2.4 6.4C8.2 11 7 12.3 7 14.5A5 5 0 0 0 17 14.5c0-2-1-3.6-2-5-.4 1-1 1.7-2 2.2.3-2.9-.2-6-1-8.7Z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-8M21 20H3"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>'
  };

  const icon = (name, cls = "icon") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;

  function toast(msg, type = "") {
    const el = document.createElement("div");
    el.className = "toast " + type; el.textContent = msg;
    $("#toast-root").appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }
  const productById = (id) => state.products.find(p => p.id === id);
  const cartCount = () => state.cart.reduce((s, i) => s + i.qty, 0);
  const isAdmin = () => Boolean(state.profile && state.profile.role === "admin") || Boolean(state.demoUser && state.demoUser.role === "admin");
  const isBackendUser = () => Boolean(API.session && API.userId && !(state.demoUser && state.user === state.demoUser));

  function persistLocal() {
    store.set("ashop_cart", state.cart); store.set("ashop_favorites", state.favorites);
    store.set("ashop_compare", state.compare); store.set("ashop_orders", state.orders);
    store.set("ashop_addresses", state.addresses); store.set("ashop_coupon", state.coupon);
  }


  /* ------------------------------------------------ product visuals (local photos + SVG fallback) */
  /* Representative local photos (assets/img/MANIFEST.md); keyed by product id so
     the same mapping applies when the catalog is replaced from the backend. */
  const PRODUCT_IMG = {
    "apple-iphone-16-pro-max":"mobile-iphone-back.webp","apple-iphone-16":"mobile-phone-hand.webp",
    "samsung-galaxy-s25-ultra":"mobile-android-front.webp","google-pixel-9-pro":"mobile-android-front.webp",
    "xiaomi-15-pro":"mobile-phone-dark.webp","honor-magic7-pro":"mobile-phone-dark.webp",
    "nothing-phone-3a-pro":"mobile-phone-dark.webp","samsung-galaxy-a56-5g":"mobile-phone-minimal.webp",
    "xiaomi-redmi-note-14-pro":"mobile-phone-minimal.webp","apple-ipad-air-m3-11":"mobile-tablet-pencil.webp",
    "samsung-galaxy-tab-s10-plus":"mobile-tablets-colorful.webp","xiaomi-pad-7-pro":"mobile-tablets-colorful.webp",
    "apple-macbook-air-m3-13":"laptop-macbook-desk.webp","apple-macbook-pro-m4-14":"laptop-macbook-purple.webp",
    "samsung-galaxy-book5-pro":"laptop-ultrabook-white.webp","asus-vivobook-15":"laptop-ultrabook-white.webp",
    "microsoft-surface-laptop-7":"laptop-ultrabook-window.webp","lenovo-ideapad-slim-3":"laptop-ultrabook-window.webp",
    "dell-xps-14":"laptop-windows-grey.webp","asus-rog-zephyrus-g14":"laptop-rgb.webp",
    "lenovo-legion-pro-5":"laptop-rgb.webp","hp-victus-15":"laptop-dark-glow.webp",
    "msi-katana-15":"laptop-dark-glow.webp","acer-nitro-v-15":"laptop-dark-glow.webp",
    "sennheiser-momentum-4":"audio-headphones-yellow.webp","edifier-w820nb-plus":"audio-headphones-yellow.webp",
    "sony-wh-1000xm5":"audio-headphones-desk.webp","bose-quietcomfort-ultra":"audio-headphones-desk.webp",
    "apple-airpods-pro-2-usb-c":"audio-earbuds-airpods.webp","sony-wf-1000xm5":"audio-earbuds-black.webp",
    "anker-soundcore-liberty-4-nc":"audio-earbuds-black.webp","samsung-galaxy-buds3-pro":"audio-earbuds-cases.webp",
    "xiaomi-redmi-buds-6-pro":"audio-earbuds-cases.webp","jbl-charge-6":"audio-speaker-portable.webp",
    "jbl-flip-7":"audio-speaker-portable.webp","marshall-emberton-iii":"audio-speaker-bookshelf.webp",
    "apple-watch-series-10-46mm":"watch-black-product.webp","samsung-galaxy-watch7-44mm":"watch-black-product.webp",
    "apple-watch-ultra-2":"watch-apps.webp","garmin-forerunner-265":"watch-wrist-dark.webp",
    "huawei-watch-gt-5-pro":"watch-wrist-dark.webp","xiaomi-watch-s4":"watch-wrist-white.webp",
    "samsung-galaxy-watch-ultra":"watch-black-box.webp","xiaomi-smart-band-9-pro":"watch-black-box.webp",
    "amazfit-gtr-4":"watch-yellow-strap.webp","honor-watch-5":"watch-yellow-strap.webp",
    "sony-playstation-5-slim":"gaming-ps5.webp","microsoft-xbox-series-x":"gaming-xbox.webp",
    "nintendo-switch-oled":"gaming-switch.webp","valve-steam-deck-oled":"gaming-steam-deck.webp",
    "asus-rog-ally-x":"gaming-steam-deck.webp","sony-dualsense-edge":"gaming-controller.webp",
    "logitech-g915-tkl":"gaming-keyboard.webp","razer-blackshark-v2-pro":"gaming-headset.webp",
    "razer-kraken-v4-pro":"gaming-headset.webp","logitech-g-pro-x-superlight-2":"gaming-mouse.webp",
    "canon-eos-r6-mark-ii":"camera-canon-white.webp","sony-alpha-7-iv":"camera-sony-dark.webp",
    "nikon-z6iii":"camera-lens-close.webp","fujifilm-x-t5":"camera-lens-close.webp",
    "canon-powershot-g7-x-mark-iii":"camera-canon-orange.webp","dji-mini-4-pro":"camera-drone.webp",
    "gopro-hero13-black":"camera-gopro.webp","dji-osmo-pocket-3":"camera-osmo-pocket.webp",
    "anker-powercore-20000-pd":"accessory-powerbank.webp","apple-magsafe-charger-25w":"accessory-magsafe.webp",
    "samsung-45w-travel-adapter":"accessory-charger.webp","baseus-gan-65w-charger":"accessory-charger.webp",
    "logitech-mx-master-3s":"accessory-mouse.webp","sandisk-extreme-pro-1tb-ssd":"accessory-ssd.webp",
    "ugreen-usb-c-hub-7-in-1":"accessory-usb-hub.webp","spigen-magsafe-wallet":"accessory-wallet.webp"
  };
  const CATEGORY_IMG = {
    mobile:"mobile-phone-hand.webp", laptop:"laptop-macbook-desk.webp",
    audio:"audio-headphones-yellow.webp", watch:"watch-black-product.webp",
    gaming:"gaming-ps5.webp", camera:"camera-canon-white.webp", accessory:"accessory-mouse.webp"
  };
  const imgSrc = (file) => "assets/img/" + file;
  function deviceShape(type, hue, label) {
    const c1 = `hsl(${hue} 82% 52%)`, c2 = `hsl(${(hue + 55) % 360} 85% 42%)`;
    const common = `<defs><linearGradient id="g${hue}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
      <rect width="400" height="328" fill="hsl(${hue} 70% 94%)"/>
      <circle cx="340" cy="42" r="105" fill="hsl(${hue} 80% 88%)"/><circle cx="35" cy="300" r="80" fill="hsl(${(hue + 60) % 360} 80% 90%)"/>`;
    let body = "";
    if (type === "phone") body = `<rect x="150" y="34" width="102" height="232" rx="24" fill="#171b26"/><rect x="159" y="48" width="84" height="204" rx="15" fill="url(#g${hue})"/><circle cx="201" cy="61" r="5" fill="#111"/><rect x="176" y="205" width="50" height="6" rx="3" fill="rgba(255,255,255,.75)"/>`;
    else if (type === "laptop") body = `<rect x="82" y="72" width="236" height="154" rx="12" fill="#171b26"/><rect x="94" y="84" width="212" height="130" rx="7" fill="url(#g${hue})"/><path d="M62 238h276l22 30H40Z" fill="#2b3242"/><rect x="168" y="246" width="64" height="8" rx="4" fill="#596579"/>`;
    else if (type === "headphones") body = `<path d="M105 218v-52a95 95 0 0 1 190 0v52" fill="none" stroke="#202633" stroke-width="24" stroke-linecap="round"/><rect x="78" y="188" width="58" height="96" rx="26" fill="url(#g${hue})"/><rect x="264" y="188" width="58" height="96" rx="26" fill="url(#g${hue})"/>`;
    else if (type === "watch") body = `<rect x="176" y="22" width="48" height="284" rx="22" fill="#202633"/><rect x="132" y="82" width="136" height="164" rx="38" fill="#111722"/><rect x="144" y="94" width="112" height="140" rx="29" fill="url(#g${hue})"/><text x="200" y="158" text-anchor="middle" font-size="34" font-weight="800" fill="#fff" font-family="Tahoma">10:09</text><circle cx="274" cy="132" r="9" fill="#394355"/>`;
    else if (type === "console") body = `<path d="M92 150c-28 0-48 58-38 88 6 18 28 18 44 2l24-24h156l24 24c16 16 38 16 44-2 10-30-10-88-38-88Z" fill="#202633"/><circle cx="145" cy="178" r="17" fill="url(#g${hue})"/><circle cx="255" cy="160" r="10" fill="#ff4d6d"/><circle cx="282" cy="182" r="10" fill="#ffd166"/><circle cx="228" cy="182" r="10" fill="#38bdf8"/><rect x="184" y="156" width="34" height="10" rx="5" fill="#596579"/>`;
    else if (type === "camera") body = `<rect x="72" y="104" width="256" height="150" rx="24" fill="#202633"/><path d="M150 104l28-34h58l24 34Z" fill="#2b3242"/><circle cx="200" cy="178" r="58" fill="#111722"/><circle cx="200" cy="178" r="42" fill="url(#g${hue})"/><circle cx="200" cy="178" r="18" fill="#0b1220"/><circle cx="292" cy="128" r="9" fill="#ff4d6d"/>`;
    else body = `<rect x="112" y="92" width="176" height="150" rx="30" fill="url(#g${hue})"/><circle cx="200" cy="151" r="34" fill="rgba(255,255,255,.9)"/><path d="M200 132v38M181 151h38" stroke="${c2}" stroke-width="11" stroke-linecap="round"/><rect x="156" y="212" width="88" height="10" rx="5" fill="rgba(255,255,255,.75)"/>`;
    return `<svg viewBox="0 0 400 328" role="img" aria-label="${esc(label)}" preserveAspectRatio="xMidYMid slice">${common}${body}
      <text x="200" y="308" text-anchor="middle" font-size="17" font-weight="800" fill="#394355" font-family="Tahoma">${esc(label)}</text></svg>`;
  }
  /* Photo with the generated SVG underneath: if the file ever fails to load the
     img removes itself and the illustration shows through. Variant 0 is the
     product's own photo; variants 1..3 borrow other same-category photos. */
  const visual = (p, variant = 0) => {
    let file = PRODUCT_IMG[p.id] || CATEGORY_IMG[p.category] || "";
    if (variant > 0) {
      const pool = [...new Set(state.products.filter(x => x.category === p.category)
        .map(x => PRODUCT_IMG[x.id]).filter(f => f && f !== file))];
      if (pool.length) file = pool[(variant - 1) % pool.length];
    }
    const label = variant === 0 ? p.brand : variant === 1 ? "نمای نزدیک" : variant === 2 ? "جزئیات محصول" : "بسته‌بندی A-Shop";
    const svg = deviceShape(p.visual, (p.hue + variant * 38) % 360, label);
    if (!file) return `<span class="ph"><span class="ph-fallback">${svg}</span></span>`;
    return `<span class="ph"><span class="ph-fallback">${svg}</span>` +
      `<img src="${imgSrc(file)}" alt="${esc(p.name)}" loading="lazy" decoding="async" onerror="this.remove()"></span>`;
  };
  const photo = (file, alt, cls = "") =>
    `<img class="${cls}" src="${imgSrc(file)}" alt="${esc(alt)}" loading="lazy" decoding="async" onerror="this.remove()">`;

  /* ------------------------------------------------ shared UI */

  function header(active = "") {
    const userLabel = state.user ? (state.profile?.display_name || state.user.displayName || "حساب من") : "ورود | ثبت‌نام";
    const favCount = state.favorites.length;
    return `<div class="top-strip"><span class="top-long">جشنواره کالای دیجیتال A-Shop؛ ارسال رایگان سفارش‌های بالای ${money(CFG.freeShippingThreshold || 2000000)} <a href="#/catalog?discount=1">مشاهده تخفیف‌ها</a></span><span class="top-short">جشنواره A-Shop؛ ارسال رایگان بالای ۲ میلیون تومان</span></div>
    <header class="site-header"><div class="container">
      <div class="header-main">
        <a class="logo" href="#/" aria-label="A-Shop"><span class="logo-mark">A</span>
          <span class="logo-word"><span class="logo-text"><b>A</b>-Shop</span><span class="logo-sub">فروشگاه کالای دیجیتال</span></span></a>
        <div class="search-wrap"><form class="search-box" id="search-form" role="search">${icon("search")}
          <input id="search-input" autocomplete="off" placeholder="جستجوی کالا، برند یا مدل…" value="${esc(state.catalog.q)}" aria-label="جستجو در A-Shop">
        </form><div id="search-suggest"></div></div>
        <div class="header-actions">
          <a class="btn btn-account" href="${state.user ? "#/account" : "#/auth"}">${icon("user")}<span>${esc(userLabel)}</span></a>
          <a class="icon-btn" href="#/account/favorites" aria-label="علاقه‌مندی‌ها">${icon("heart")}
            ${favCount ? `<span class="badge">${faNum(favCount)}</span>` : ""}</a>
          <button class="icon-btn" data-action="open-cart" aria-label="سبد خرید">${icon("cart")}
            ${cartCount() ? `<span class="badge">${faNum(cartCount())}</span>` : ""}</button>
        </div>
      </div>
      <nav class="main-nav" aria-label="دسته‌بندی‌ها"><div class="nav-row">
        <div class="mega"><a class="nav-link strong ${active === "catalog" ? "active" : ""}" href="#/catalog">${icon("grid")} دسته‌بندی کالاها ${icon("chevron", "icon nav-chev")}</a>
          <div class="mega-panel">
            <div class="mega-list">${state.categories.map(c => `<a class="mega-item" href="#/catalog?cat=${c.id}">
              <span class="mega-thumb">${photo(CATEGORY_IMG[c.id] || "hero-gadgets-minimal.webp", c.name)}</span>
              <span class="mega-text"><b>${esc(c.name)}</b><small>${faNum(state.products.filter(p => p.category === c.id).length)} محصول</small></span>
              ${icon("chevron", "icon mega-chev")}</a>`).join("")}</div>
            <a class="mega-feature" href="#/catalog?discount=1">
              ${photo("hero-gadgets-minimal.webp", "جشنواره کالای دیجیتال A-Shop")}
              <span class="mega-feature-copy"><small>جشنواره A-Shop</small><b>تا ۳۰٪ تخفیف روی منتخب کالای دیجیتال</b>
              <span class="mega-feature-cta">مشاهده پیشنهادها ${icon("arrow", "icon icon-sm")}</span></span></a>
          </div></div>
        <a class="nav-link nav-hot" href="#/catalog?discount=1">${icon("flame", "icon icon-sm")} شگفت‌انگیزها</a>
        <a class="nav-link" href="#/catalog?sort=sold">پرفروش‌ترین‌ها</a>
        <a class="nav-link" href="#/catalog?sort=newest">جدیدترین‌ها</a>
        <a class="nav-link nav-extra" href="#/account/favorites">علاقه‌مندی‌ها</a>
        <a class="nav-link nav-extra" href="#/account/orders">پیگیری سفارش</a>
        <a class="nav-link nav-extra" href="#/guide">راهنمای خرید</a>
        ${isAdmin() ? '<a class="nav-link nav-extra" href="#/admin">پنل مدیریت</a>' : ""}
        <span class="location">${icon("pin", "icon icon-sm")} ارسال به سراسر ایران</span>
      </div></nav>
    </div></header>`;
  }


  function footer() {
    const status = state.backend === "online" ? ["online", "بک‌اند آریانت متصل است"]
      : state.backend === "checking" ? ["", "در حال بررسی اتصال بک‌اند"] : ["offline", "حالت نمایشی محلی فعال است"];
    const credits = [
      ["Liam Dawe/GamingOnLinux", "https://commons.wikimedia.org/wiki/File:Steam_Deck_(front).jpg"],
      ["Benlisquare", "https://commons.wikimedia.org/wiki/File:GoPro_Hero_8_Black_and_Hero_11_Black.JPG"],
      ["Jedesto", "https://commons.wikimedia.org/wiki/File:DJI_Osmo_Pocket.jpg"],
      ["Mk2010", "https://commons.wikimedia.org/wiki/File:Charging_a_smartphone_with_a_USB_power_bank.jpg"],
      ["Dieter1968", "https://commons.wikimedia.org/wiki/File:USB_C_Hub.png"]
    ];
    return `<footer class="site-footer">
    <div class="container">
      <section class="trust">
        ${[["truck", "ارسال سریع", "به سراسر ایران"], ["shield", "ضمانت اصالت کالا", "گارانتی معتبر شرکتی"],
           ["refresh", "۷ روز مهلت بازگشت", "در صورت عدم استفاده"], ["card", "پرداخت هنگام تحویل", "بدون نیاز به درگاه آنلاین"],
           ["headset", "پشتیبانی پاسخ‌گو", "همراه شما تا تحویل"]].map(x =>
          `<div class="trust-item"><span class="trust-icon">${icon(x[0])}</span><span><b>${x[1]}</b><small>${x[2]}</small></span></div>`).join("")}
      </section>
      <div class="footer-grid">
        <div class="footer-about"><a class="logo" href="#/"><span class="logo-mark">A</span><span class="logo-text"><b>A</b>-Shop</span></a>
          <p>فروشگاه اینترنتی کالای دیجیتال؛ موبایل، لپ‌تاپ، گیمینگ، دوربین و لوازم جانبی با گارانتی معتبر و پرداخت هنگام تحویل.</p>
          <p class="backend-status"><span class="status-dot ${status[0]}"></span>${status[1]}</p></div>
        <div><h4>خرید از A-Shop</h4>${state.categories.slice(0, 5).map(c => `<a href="#/catalog?cat=${c.id}">${esc(c.name)}</a>`).join("")}</div>
        <div><h4>خدمات مشتریان</h4><a href="#/account/orders">پیگیری سفارش</a><a href="#/cart">سبد خرید</a><a href="#/account/favorites">علاقه‌مندی‌ها</a><a href="#/auth">حساب کاربری</a></div>
        <div><h4>درباره پروژه</h4><a href="#/guide">راهنمای خرید</a><a href="#/admin">پنل مدیریت</a><span class="footer-note">پروژه دانشگاهی با بک‌اند واقعی و هزینه صفر</span></div>
      </div>
      <p class="image-credits">اعتبار تصاویر: عکس‌های محصول نمایشی‌اند؛ برخی از
        ${credits.map(c => `<a href="${c[1]}" target="_blank" rel="noopener" dir="ltr">${c[0]}</a>`).join("، ")}
        در ویکی‌مدیا کامنز با مجوز <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener" dir="ltr">CC BY-SA 4.0</a>
        و سایر تصاویر از Unsplash.</p>
      <div class="footer-bottom"><span>© A-Shop — تمامی حقوق محفوظ است.</span><span>قیمت‌ها به تومان و مخصوص نمایش آموزشی پروژه‌اند.</span></div>
    </div></footer>
    <nav class="mobile-nav" aria-label="ناوبری اصلی">
      <a href="#/" class="${location.hash === "#/" || location.hash === "" ? "active" : ""}">${icon("home")}خانه</a>
      <a href="#/catalog">${icon("grid")}دسته‌بندی</a>
      <a href="#/catalog?discount=1">${icon("bolt")}شگفت‌انگیز</a>
      <a href="#/cart">${icon("cart")}سبد${cartCount() ? `<span class="badge">${faNum(cartCount())}</span>` : ""}</a>
      <a href="${state.user ? "#/account" : "#/auth"}">${icon("user")}حساب من</a>
    </nav>
    ${state.compare.length ? `<div class="compare-bar"><span>${icon("scale", "icon icon-sm")} ${faNum(state.compare.length)} کالا برای مقایسه</span>
      <button class="btn btn-primary btn-sm" data-action="show-compare">مقایسه</button>
      <button class="btn btn-sm btn-compare-clear" data-action="clear-compare">پاک‌کردن</button></div>` : ""}`;
  }


  function productCard(p) {
    const fav = state.favorites.includes(p.id);
    const spec = (p.features && p.features[0]) || "";
    return `<article class="product-card${p.stock === 0 ? " is-out" : ""}">
      <a class="product-visual" href="#/product/${p.id}" aria-label="${esc(p.name)}">${visual(p)}</a>
      <button class="fav-btn ${fav ? "active" : ""}" data-action="toggle-fav" data-id="${p.id}"
        aria-label="${fav ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}">${icon("heart")}</button>
      <div class="card-body">
        <div class="card-brand-row"><span class="card-brand" dir="ltr">${esc(p.brand)}</span>
          <span class="rating">${icon("star", "icon icon-star")} ${faNum(p.rating)}<span class="rating-count">(${faNum(p.reviewsCount)})</span></span></div>
        <a class="product-name" href="#/product/${p.id}"><bdi>${esc(p.name)}</bdi></a>
        ${spec ? `<div class="card-spec"><bdi>${esc(spec)}</bdi></div>` : ""}
        <div class="product-meta">
          ${p.stock === 0 ? '<span class="stock-out">ناموجود</span>'
            : p.stock <= 5 ? `<span class="stock-low">تنها ${faNum(p.stock)} عدد در انبار مانده</span>`
            : '<span class="stock-ok">موجود در انبار</span>'}
        </div>
        <div class="price-block">
          <div class="price-old-row">${p.discount
            ? `<span class="discount">٪${faNum(p.discount)}</span><span class="old-price">${faNum(p.oldPrice)}</span>` : ""}</div>
          <div class="price">${faNum(p.price)} <small>تومان</small></div>
        </div>
        <button class="btn btn-primary btn-block btn-add" data-action="add-cart" data-id="${p.id}" ${p.stock === 0 ? "disabled" : ""}>
          ${p.stock === 0 ? "ناموجود" : `${icon("cart", "icon icon-sm")} افزودن به سبد`}</button>
      </div></article>`;
  }
  const rail = (title, sub, items, more = "#/catalog") => `<section class="section">
    <div class="section-head"><div class="section-titles"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>
    <a class="more" href="${more}">مشاهده همه ${icon("arrow", "icon icon-sm")}</a></div>
    <div class="rail">${items.map(productCard).join("")}</div></section>`;

  /* ------------------------------------------------ home */

  function homeView() {
    const amazing = state.products.filter(p => p.amazing).sort((a,b)=>b.discount-a.discount).slice(0,14);
    const best = [...state.products].sort((a,b)=>b.sold-a.sold).slice(0,14);
    const newest = [...state.products].reverse().slice(0,14);
    const recommended = [...state.products].sort((a,b)=>b.rating*b.reviewsCount-a.rating*a.reviewsCount).slice(0,14);
    const slides = [
      ["جشنواره کالای دیجیتال","تا ۳۰٪ تخفیف روی موبایل، هدفون و لوازم جانبی منتخب","#/catalog?discount=1","hero-gadgets-minimal.webp"],
      ["پرچم‌داران جدید رسیدند","آیفون، گلکسی و شیائومی با گارانتی معتبر و پرداخت هنگام تحویل","#/catalog?cat=mobile","hero-flatlay.webp"],
      ["دنیای گیمینگ A-Shop","کنسول، دسته و تجهیزات حرفه‌ای برای بازی بدون وقفه","#/catalog?cat=gaming","hero-desk-topdown.webp"]
    ];
    const articles = [
      ["راهنمای خرید گوشی در ۲۰۲۶","دوربین، باتری یا قدرت پردازش؟ اولویت‌ها را درست بچینید.","mobile-phone-minimal.webp"],
      ["لپ‌تاپ دانشجویی یا گیمینگ؟","تفاوت‌های مهمی که قبل از پرداخت باید بدانید.","laptop-ultrabook-window.webp"],
      ["هدفون حذف نویز چطور کار می‌کند؟","ANC، باتری و کیفیت صدا به زبان ساده.","audio-earbuds-cases.webp"]
    ];
    return `${header("home")}<main class="container">
      <section class="hero"><div class="hero-grid">
        <div class="hero-slider">${slides.map((s,i)=>`<div class="hero-slide ${i===state.heroIndex?'active':''}">
          <img class="hero-img" src="${imgSrc(s[3])}" alt="" ${i===0?'fetchpriority="high"':'loading="lazy"'} decoding="async" onerror="this.remove()">
          <div class="hero-copy"><span class="eyebrow">${icon("bolt","icon icon-sm")} جشنواره A-Shop</span><h1>${s[0]}</h1><p>${s[1]}</p>
          <a class="btn btn-primary btn-hero" href="${s[2]}">همین حالا خرید کنید ${icon("arrow","icon icon-sm")}</a></div></div>`).join("")}
          <div class="hero-dots">${slides.map((_,i)=>`<button data-action="hero" data-index="${i}" class="${i===state.heroIndex?'active':''}" aria-label="اسلاید ${i+1}"></button>`).join("")}</div>
        </div>
        <div class="hero-side">
          <a class="promo-card" href="#/catalog?cat=audio">${photo("audio-headphones-desk.webp","هدفون و اسپیکر")}
            <span class="promo-copy"><h3>صدای حرفه‌ای</h3><p>هدفون و اسپیکر برندهای برتر</p>
            <span class="promo-cta">خرید کنید ${icon("arrow","icon icon-sm")}</span></span></a>
          <a class="promo-card" href="#/catalog?cat=watch">${photo("watch-wrist-white.webp","ساعت هوشمند")}
            <span class="promo-copy"><h3>ساعت هوشمند</h3><p>سلامتی و اعلان‌ها روی مچ شما</p>
            <span class="promo-cta">خرید کنید ${icon("arrow","icon icon-sm")}</span></span></a>
        </div></div></section>
      <section class="trust-strip">
        ${[["truck","ارسال سریع به سراسر ایران"],["shield","ضمانت اصالت کالا"],["refresh","۷ روز مهلت بازگشت"],
           ["card","پرداخت هنگام تحویل"],["headset","پشتیبانی پاسخ‌گو"]].map(x =>
          `<div class="trust-strip-item">${icon(x[0])}<span>${x[1]}</span></div>`).join("")}
      </section>
      <section class="section amazing"><div class="section-head amazing-head">
        <div class="section-titles"><h2>${icon("bolt","icon")} پیشنهاد شگفت‌انگیز</h2>
        <p>منتخب تخفیف‌های امروز A-Shop</p></div>
        <div class="amazing-side"><span class="countdown-label">پایان پیشنهاد امروز</span>
        <div class="countdown" id="countdown"><span>۰۰</span>:<span>۰۰</span>:<span>۰۰</span></div>
        <a class="more more-light" href="#/catalog?discount=1">مشاهده همه ${icon("arrow","icon icon-sm")}</a></div></div>
        <div class="rail rail-amazing">${amazing.map(productCard).join("")}</div></section>
      <section class="section"><div class="section-head"><div class="section-titles">
        <h2>دسته‌بندی‌های A-Shop</h2><p>هرچه برای دنیای دیجیتال لازم دارید</p></div></div>
        <div class="cat-bento">${state.categories.map((c,i)=>`<a class="cat-tile${i===0?" cat-wide":""}" href="#/catalog?cat=${c.id}">
          ${photo(CATEGORY_IMG[c.id] || "hero-gadgets-minimal.webp", c.name)}
          <span class="cat-copy"><b>${esc(c.name)}</b>
          <small>${faNum(state.products.filter(p => p.category === c.id).length)} محصول</small></span></a>`).join("")}</div></section>
      <section class="section banner-grid">${[
        ["موبایل و تبلت","جدیدترین پرچم‌داران","#/catalog?cat=mobile","mobile-iphone-back.webp"],
        ["لپ‌تاپ گیمینگ","قدرت برای بازی و خلق","#/catalog?cat=laptop","laptop-rgb.webp"],
        ["دوربین حرفه‌ای","ثبت لحظه‌ها با جزئیات","#/catalog?cat=camera","camera-sony-dark.webp"],
        ["لوازم جانبی","کامل‌کننده تجربه دیجیتال","#/catalog?cat=accessory","accessory-magsafe.webp"]
      ].map(b=>`<a class="mini-banner" href="${b[2]}">${photo(b[3],b[0])}
        <span class="mini-banner-copy"><h3>${b[0]}</h3><p>${b[1]}</p></span></a>`).join("")}</section>
      ${rail("پرفروش‌ترین‌ها","انتخاب خریداران A-Shop",best,"#/catalog?sort=sold")}
      <section class="section"><div class="section-head"><div class="section-titles">
        <h2>برندهای محبوب</h2><p>کالای اصل از برندهای معتبر جهانی</p></div></div>
        <div class="brands">${state.brands.slice(0,16).map(b=>`<a class="brand-cell" href="#/catalog?brand=${b.id}"><span dir="ltr">${esc(b.name)}</span></a>`).join("")}</div></section>
      ${rail("جدیدترین محصولات","تازه‌ترین کالاهای فروشگاه",newest,"#/catalog?sort=newest")}
      ${rail("پیشنهاد A-Shop برای شما","بر اساس امتیاز و محبوبیت کاربران",recommended)}
      <section class="section"><div class="section-head"><div class="section-titles">
        <h2>راهنمای خرید</h2><p>قبل از خرید، هوشمندانه‌تر انتخاب کنید</p></div>
        <a class="more" href="#/guide">همه مقاله‌ها ${icon("arrow","icon icon-sm")}</a></div>
        <div class="articles">${articles.map(a=>`<a class="article" href="#/guide">
          <div class="article-art">${photo(a[2],a[0])}</div>
          <div class="article-body"><h3>${a[0]}</h3><p>${a[1]}</p>
          <span class="article-more">ادامه مطلب ${icon("arrow","icon icon-sm")}</span></div></a>`).join("")}</div></section>
    </main>${footer()}`;
  }

  /* ------------------------------------------------ catalog */
  function filteredProducts() {
    const f = state.catalog; let items = [...state.products];
    if (f.cat) items = items.filter(p => p.category === f.cat);
    if (f.brands.length) items = items.filter(p => f.brands.includes(p.brandId));
    if (f.q) { const q = f.q.trim().toLowerCase();
      items = items.filter(p => (p.name+" "+p.brand+" "+p.categoryName+" "+p.tags.join(" ")).toLowerCase().includes(q)); }
    if (f.min) items = items.filter(p => p.price >= Number(f.min));
    if (f.max) items = items.filter(p => p.price <= Number(f.max));
    if (f.stock) items = items.filter(p => p.stock > 0);
    if (f.discount) items = items.filter(p => p.discount > 0);
    if (f.rating) items = items.filter(p => p.rating >= Number(f.rating));
    const sorters = {
      popular:(a,b)=>b.reviewsCount-a.reviewsCount, sold:(a,b)=>b.sold-a.sold,
      newest:(a,b)=>String(b.sku).localeCompare(String(a.sku)),
      cheap:(a,b)=>a.price-b.price, expensive:(a,b)=>b.price-a.price,
      rating:(a,b)=>b.rating-a.rating, discount:(a,b)=>b.discount-a.discount
    };
    return items.sort(sorters[f.sort] || sorters.popular);
  }

  function catalogView() {
    const f = state.catalog, items = filteredProducts();
    const catName = state.categories.find(c=>c.id===f.cat)?.name;
    const sorts = [["popular","محبوب‌ترین"],["sold","پرفروش‌ترین"],["newest","جدیدترین"],["cheap","ارزان‌ترین"],["expensive","گران‌ترین"],["rating","بیشترین امتیاز"],["discount","بیشترین تخفیف"]];
    const activeChips = [
      ...(catName ? [catName] : []),
      ...f.brands.map(id => state.brands.find(b=>b.id===id)?.name).filter(Boolean),
      ...(f.q ? [`جستجو: ${f.q}`] : []),
      ...(f.discount ? ["فقط تخفیف‌دارها"] : []),
      ...(f.stock ? ["فقط موجودها"] : []),
      ...(f.rating ? ["امتیاز ۴.۵ به بالا"] : []),
      ...(f.min || f.max ? ["محدوده قیمت"] : [])
    ];
    return `${header("catalog")}<main class="container">
      <div class="breadcrumbs"><a href="#/">A-Shop</a> ${icon("chevron","icon icon-xs")} <a href="#/catalog">کالای دیجیتال</a>${catName?` ${icon("chevron","icon icon-xs")} ${esc(catName)}`:""}${f.q?` ${icon("chevron","icon icon-xs")} جستجو: ${esc(f.q)}`:""}</div>
      <div class="catalog-layout">
        <aside class="filters" aria-label="فیلترهای کاتالوگ">
          <input type="checkbox" id="filters-open" class="filters-toggle">
          <label class="filters-summary" for="filters-open">${icon("grid","icon icon-sm")} فیلترها
            ${activeChips.length?`<span class="page-title-count">${faNum(activeChips.length)} فعال</span>`:""}
            ${icon("chevron","icon filters-chev")}</label>
          <div class="filters-body">
          <div class="filters-head"><h3>${icon("grid","icon icon-sm")} فیلترها</h3>
            ${activeChips.length?`<button class="btn btn-ghost btn-sm" data-action="clear-filters">حذف همه</button>`:""}</div>
          <div class="filter-group"><h4>دسته‌بندی</h4>
            <label class="check"><input type="radio" name="f-cat" value="" ${!f.cat?"checked":""}> همه دسته‌ها</label>
            ${state.categories.map(c=>`<label class="check"><input type="radio" name="f-cat" value="${c.id}" ${f.cat===c.id?"checked":""}> ${esc(c.name)}
              <span class="check-count">${faNum(state.products.filter(p=>p.category===c.id).length)}</span></label>`).join("")}</div>
          <div class="filter-group"><h4>برند</h4><div class="brand-filter-list">
            ${state.brands.map(b=>`<label class="check"><input type="checkbox" name="f-brand" value="${b.id}" ${f.brands.includes(b.id)?"checked":""}> <span dir="ltr">${esc(b.name)}</span></label>`).join("")}</div></div>
          <div class="filter-group"><h4>محدوده قیمت (تومان)</h4><div class="range-row">
            <input class="input" id="f-min" type="number" min="0" placeholder="از" value="${esc(f.min)}" aria-label="حداقل قیمت">
            <input class="input" id="f-max" type="number" min="0" placeholder="تا" value="${esc(f.max)}" aria-label="حداکثر قیمت"></div></div>
          <div class="filter-group filter-toggles">
            <label class="check"><input type="checkbox" id="f-stock" ${f.stock?"checked":""}> فقط کالاهای موجود</label>
            <label class="check"><input type="checkbox" id="f-discount" ${f.discount?"checked":""}> فقط تخفیف‌دارها</label>
            <label class="check"><input type="checkbox" id="f-rating" ${f.rating?"checked":""}> امتیاز ۴.۵ به بالا</label></div>
          <button class="btn btn-primary btn-block" data-action="apply-filters">اعمال فیلتر</button>
          <button class="btn btn-ghost btn-block" data-action="clear-filters">حذف همه فیلترها</button>
          </div>
        </aside>
        <section class="catalog-main">
          <div class="catalog-head">
            <div class="catalog-title"><h1>${catName ? esc(catName) : f.q ? `نتایج جستجو برای «${esc(f.q)}»` : "همه کالاها"}</h1>
            <span class="result-count">${faNum(items.length)} کالا</span></div>
            ${activeChips.length?`<div class="active-chips">${activeChips.map(c=>`<span class="active-chip">${esc(c)}</span>`).join("")}
              <button class="active-chip active-chip-clear" data-action="clear-filters">${icon("x","icon icon-xs")} حذف فیلترها</button></div>`:""}
            <div class="sort-row"><span class="sort-label">مرتب‌سازی:</span>
              <div class="sort-pills">${sorts.map(s=>`<button class="sort-btn ${f.sort===s[0]?"active":""}" data-action="sort" data-sort="${s[0]}">${s[1]}</button>`).join("")}</div></div>
          </div>
          ${items.length?`<div class="product-grid">${items.map(productCard).join("")}</div>`
            :`<div class="empty"><span class="empty-icon">${icon("search")}</span><h3>کالایی پیدا نشد</h3><p>فیلترها را کمتر کنید یا عبارت دیگری جستجو کنید.</p>
              <button class="btn btn-primary" data-action="clear-filters">حذف فیلترها</button></div>`}
        </section>
      </div></main>${footer()}`;
  }

  /* ------------------------------------------------ product */
  function reviewsFor(p) {
    return (state.remoteReviews && state.remoteReviews[p.id]) || DATA.reviews.filter(r=>r.productId===p.id);
  }

  const COLOR_DOT = { "مشکی":"#1c1e24", "سفید":"#ffffff", "نقره‌ای":"#c9ccd4", "آبی":"#3b6fd4",
    "طوسی":"#8a8f98", "تیتانیوم":"#b8a894", "سبز":"#3d9970", "قرمز":"#c8102e", "طلایی":"#d4af37" };
  function productView(id) {
    const p = productById(id);
    if (!p) return `${header()}<main class="container"><div class="empty panel empty-page">
      <span class="empty-icon">${icon("search")}</span><h2>محصول پیدا نشد</h2>
      <p>این کالا شاید حذف شده باشد؛ از کاتالوگ ادامه دهید.</p>
      <a class="btn btn-primary" href="#/catalog">بازگشت به فروشگاه</a></div></main>${footer()}`;
    if (!state.selectedVariant) state.selectedVariant = p.variants[0] || "";
    if (!state.selectedColor) state.selectedColor = p.colors[0] || "";
    const related = state.products.filter(x=>x.category===p.category && x.id!==p.id).slice(0,10);
    const reviews = reviewsFor(p);
    const fav = state.favorites.includes(p.id), inCompare = state.compare.includes(p.id);
    const avg = reviews.length ? (reviews.reduce((s,r)=>s+(+r.rating||0),0)/reviews.length) : p.rating;
    return `${header()}<main class="container product-page">
      <div class="breadcrumbs"><a href="#/">A-Shop</a> ${icon("chevron","icon icon-xs")}
        <a href="#/catalog?cat=${p.category}">${esc(p.categoryName)}</a> ${icon("chevron","icon icon-xs")} <bdi>${esc(p.name)}</bdi></div>
      <div class="product-layout">
        <section class="panel gallery-panel">
          <div class="gallery-main" id="gallery-main">${visual(p,state.galleryIndex)}
            ${p.discount?`<span class="gallery-badge">٪${faNum(p.discount)} تخفیف</span>`:""}</div>
          <div class="thumbs">${[0,1,2,3].map(i=>`<button class="thumb ${i===state.galleryIndex?"active":""}" data-action="gallery" data-index="${i}" data-id="${p.id}" aria-label="تصویر ${faNum(i+1)}">${visual(p,i)}</button>`).join("")}</div>
          <div class="chip-row gallery-actions">
            <button class="chip ${fav?"active":""}" data-action="toggle-fav" data-id="${p.id}">${icon("heart","icon icon-sm")} علاقه‌مندی</button>
            <button class="chip ${inCompare?"active":""}" data-action="toggle-compare" data-id="${p.id}">${icon("scale","icon icon-sm")} مقایسه</button>
            <button class="chip" data-action="share" data-id="${p.id}">${icon("share","icon icon-sm")} اشتراک‌گذاری</button>
          </div></section>
        <section class="panel info-panel">
          <div class="info-top"><span class="pill" dir="ltr">${esc(p.brand)}</span>
            <span class="pill pill-neutral">کد کالا <bdi>${esc(p.sku)}</bdi></span>
            <span class="pill pill-neutral">${esc(p.categoryName)}</span></div>
          <h1 class="product-title"><bdi>${esc(p.name)}</bdi></h1>
          <div class="product-meta info-meta">
            <span class="rating rating-pill">${icon("star","icon icon-star")} ${faNum(p.rating)}</span>
            <span>${faNum(p.reviewsCount)} دیدگاه</span><span class="meta-dot"></span>
            <span>${faNum(p.sold)} فروش</span><span class="meta-dot"></span>
            <span class="${p.stock>0?"stock-ok":"stock-out"}">${p.stock>0?"موجود در انبار A-Shop":"ناموجود"}</span></div>
          <div class="info-divider"></div>
          ${p.colors.length?`<h4 class="option-title">رنگ: <b>${esc(state.selectedColor)}</b></h4>
          <div class="chip-row">${p.colors.map(c=>`<button class="chip chip-color ${c===state.selectedColor?"active":""}" data-action="color" data-value="${esc(c)}">
            <span class="color-dot" style="background:${COLOR_DOT[c]||"#d7dce4"}"></span>${esc(c)}</button>`).join("")}</div>`:""}
          ${p.variants.length?`<h4 class="option-title">نسخه</h4>
          <div class="chip-row">${p.variants.map(v=>`<button class="chip chip-variant ${v===state.selectedVariant?"active":""}" data-action="variant" data-value="${esc(v)}">
            ${v===state.selectedVariant?icon("check","icon icon-sm"):""}<bdi>${esc(v)}</bdi></button>`).join("")}</div>`:""}
          <h4 class="option-title">ویژگی‌های اصلی</h4>
          <ul class="feature-list">${p.features.map(f=>`<li>${icon("check","icon icon-sm")}<span><bdi>${esc(f)}</bdi></span></li>`).join("")}</ul>
          <p class="product-desc">${esc(p.description)}</p>
        </section>
        <aside class="panel seller-box">
          <div class="seller-head"><span class="seller-icon">${icon("store")}</span>
            <span><small>فروشنده</small><b>${esc(p.seller)}</b></span>
            <span class="pill green seller-verified">${icon("shield","icon icon-xs")} تأییدشده</span></div>
          <div class="buy-row"><span>${icon("shield","icon icon-sm")} گارانتی</span><b>${esc(p.warranty)}</b></div>
          <div class="buy-row"><span>${icon("box","icon icon-sm")} موجودی</span>
            <b class="${p.stock<=5&&p.stock>0?"stock-low":""}">${p.stock>0?faNum(p.stock)+" عدد":"ناموجود"}</b></div>
          <div class="buy-row"><span>${icon("truck","icon icon-sm")} ارسال</span><b>سریع به سراسر ایران</b></div>
          <div class="buy-row"><span>${icon("wallet","icon icon-sm")} پرداخت</span><b>هنگام تحویل یا تماس فروشگاه</b></div>
          <div class="buy-price">
            ${p.discount?`<div class="price-old-row"><span class="discount">٪${faNum(p.discount)}</span><span class="old-price">${faNum(p.oldPrice)}</span></div>`:""}
            <div class="price price-lg">${faNum(p.price)} <small>تومان</small></div></div>
          <button class="btn btn-primary btn-block btn-buy" data-action="add-cart" data-id="${p.id}" ${p.stock===0?"disabled":""}>
            ${p.stock===0?"ناموجود":`${icon("cart","icon icon-sm")} افزودن به سبد خرید`}</button>
          <a class="btn btn-block btn-view-cart" href="#/cart">مشاهده سبد خرید</a>
          <ul class="buy-trust">
            <li>${icon("shield","icon icon-sm")} ضمانت اصالت و سلامت فیزیکی کالا</li>
            <li>${icon("refresh","icon icon-sm")} ۷ روز مهلت بازگشت در صورت عدم استفاده</li>
            <li>${icon("card","icon icon-sm")} پرداخت هنگام تحویل، بدون درگاه آنلاین</li>
          </ul>
        </aside>
      </div>
      <section class="panel content-panel"><h2>مشخصات فنی</h2>
        <table class="spec-table">${Object.entries(p.specs).map(([k,v])=>`<tr><th>${esc(k)}</th><td><bdi>${esc(v)}</bdi></td></tr>`).join("")}</table></section>
      <section class="panel content-panel">
        <div class="section-head"><div class="section-titles"><h2>دیدگاه کاربران</h2>
          <p>${reviews.length?`میانگین امتیاز ${faNum(Math.round(avg*10)/10)} از ۵ بر اساس ${faNum(reviews.length)} دیدگاه`:"هنوز دیدگاهی برای این کالا ثبت نشده است"}</p></div>
          <button class="btn btn-sm btn-head-action" data-action="write-review" data-id="${p.id}">${icon("plus","icon icon-sm")} ثبت دیدگاه</button></div>
        ${reviews.length?reviews.map(r=>`<article class="review">
          <div class="review-head"><span class="avatar">${esc(String(r.displayName||r.display_name||"ک").trim().charAt(0))}</span>
            <span class="review-who"><b>${esc(r.displayName||r.display_name||"کاربر A-Shop")}</b>
            ${r.verified?`<small class="verified">${icon("check","icon icon-xs")} خریدار تأییدشده</small>`:""}</span>
            <span class="stars" aria-label="امتیاز ${faNum(r.rating)} از ۵">${"★".repeat(r.rating)}${"☆".repeat(5-r.rating)}</span></div>
          <b class="review-title">${esc(r.title||"دیدگاه کاربر")}</b>
          <p>${esc(r.body||"")}</p>
          <small class="review-helpful">${faNum(r.helpful||0)} نفر این دیدگاه را مفید دانستند</small></article>`).join("")
        :`<div class="empty empty-inline"><span class="empty-icon">${icon("star")}</span>
          <h3>اولین دیدگاه را شما بنویسید</h3><p>تجربه‌تان به خریداران بعدی کمک می‌کند.</p></div>`}
        <div class="qa-box"><h3>پرسش و پاسخ</h3>
        <p>سؤال خود را ثبت کنید؛ پاسخ فروشنده پس از بررسی نمایش داده می‌شود.</p>
        <form id="question-form" data-id="${p.id}" class="inline-form">
          <input class="input" name="question" required placeholder="سؤال شما درباره این کالا" aria-label="سؤال شما">
          <button class="btn">ثبت پرسش</button></form></div></section>
      ${rail("کالاهای مرتبط","محصولات مشابه در همین دسته",related,`#/catalog?cat=${p.category}`)}
    </main>
    <div class="sticky-buy"><div class="sticky-buy-price"><b>${faNum(p.price)} تومان</b>
      <span class="${p.stock>0?"stock-ok":"stock-out"}">${p.stock>0?"موجود در انبار":"ناموجود"}</span></div>
      <button class="btn btn-primary" data-action="add-cart" data-id="${p.id}" ${p.stock===0?"disabled":""}>افزودن به سبد</button></div>
    ${footer()}`;
  }

  /* ------------------------------------------------ cart & checkout */
  function cartTotals() {
    const subtotal = state.cart.reduce((s,i)=>{const p=productById(i.id);return s+(p?p.price*i.qty:0)},0);
    let discount = 0;
    if (state.coupon) {
      const c = state.coupons.find(x=>x.code===state.coupon && x.isActive);
      if (c && subtotal >= c.minTotal) discount = Math.min(Math.floor(subtotal*c.percent/100), c.maxDiscount || Infinity);
    }
    const shipping = subtotal===0 || subtotal-discount >= (CFG.freeShippingThreshold||2000000) ? 0 : (CFG.shippingCost||79000);
    return {subtotal,discount,shipping,total:subtotal-discount+shipping};
  }

  function summaryBox(buttonHtml) {
    const t = cartTotals();
    const threshold = CFG.freeShippingThreshold || 2000000;
    const progress = Math.min(100, Math.round((t.subtotal - t.discount) / threshold * 100));
    const remaining = threshold - (t.subtotal - t.discount);
    return `<aside class="panel summary-box"><h3>خلاصه سفارش</h3>
      <div class="summary-row"><span>قیمت کالاها (${faNum(cartCount())})</span><b>${money(t.subtotal)}</b></div>
      <div class="summary-row"><span>تخفیف کد</span><b class="summary-discount">${money(t.discount)}</b></div>
      <div class="summary-row"><span>هزینه ارسال</span><b>${t.shipping?money(t.shipping):"رایگان"}</b></div>
      ${t.subtotal?`<div class="ship-progress">
        <div class="ship-progress-bar"><span style="width:${progress}%"></span></div>
        <small>${remaining>0?`با ${money(remaining)} خرید بیشتر، ارسال رایگان می‌شود`:"ارسال سفارش شما رایگان است"}</small></div>`:""}
      <div class="summary-row total"><span>مبلغ قابل پرداخت</span><span>${money(t.total)}</span></div>
      <p class="summary-note">${icon("wallet","icon icon-sm")} پرداخت آنلاین نداریم؛ هنگام تحویل پرداخت کنید یا فروشگاه برای هماهنگی تماس می‌گیرد.</p>
      ${buttonHtml}
      <ul class="buy-trust">
        <li>${icon("shield","icon icon-sm")} ضمانت اصالت کالا</li>
        <li>${icon("refresh","icon icon-sm")} ۷ روز مهلت بازگشت</li>
      </ul></aside>`;
  }
  function cartView() {
    if (!state.cart.length) return `${header()}<main class="container"><div class="empty panel empty-page">
      <span class="empty-icon">${icon("cart")}</span><h2>سبد خرید شما خالی است</h2>
      <p>از پیشنهادهای شگفت‌انگیز A-Shop شروع کنید.</p>
      <a class="btn btn-primary" href="#/catalog?discount=1">مشاهده تخفیف‌ها</a></div></main>${footer()}`;
    return `${header()}<main class="container">
      <div class="breadcrumbs"><a href="#/">A-Shop</a> ${icon("chevron","icon icon-xs")} سبد خرید</div>
      <h1 class="page-title">سبد خرید <span class="page-title-count">${faNum(cartCount())} کالا</span></h1>
      <div class="two-col"><section class="panel cart-panel">
        ${state.cart.map(i=>{const p=productById(i.id); if(!p)return""; return `<article class="cart-item">
          <a class="cart-thumb" href="#/product/${p.id}">${visual(p)}</a>
          <div class="cart-info"><a class="cart-name" href="#/product/${p.id}"><bdi>${esc(p.name)}</bdi></a>
            <div class="cart-sub"><bdi>${esc(i.variant||p.variants[0]||"")}</bdi> · ${esc(p.warranty)}</div>
            <div class="${p.stock>0?"stock-ok":"stock-out"}">${p.stock>0?"موجود در انبار":"ناموجود"}</div>
            <div class="cart-controls">
              <span class="qty"><button data-action="qty" data-id="${p.id}" data-variant="${esc(i.variant)}" data-delta="1" aria-label="افزایش تعداد">+</button>
                <span>${faNum(i.qty)}</span>
                <button data-action="qty" data-id="${p.id}" data-variant="${esc(i.variant)}" data-delta="-1" aria-label="کاهش تعداد">−</button></span>
              <button class="btn btn-ghost btn-sm" data-action="remove-cart" data-id="${p.id}" data-variant="${esc(i.variant)}">${icon("trash","icon icon-sm")} حذف</button>
              <button class="btn btn-ghost btn-sm" data-action="save-later" data-id="${p.id}" data-variant="${esc(i.variant)}">${icon("heart","icon icon-sm")} انتقال به علاقه‌مندی‌ها</button>
            </div></div>
          <div class="cart-side"><b>${money(p.price*i.qty)}</b>
            ${p.discount?`<div class="old-price">${faNum(p.oldPrice*i.qty)}</div>
            <span class="discount">٪${faNum(p.discount)}</span>`:""}</div></article>`}).join("")}
        <form id="coupon-form" class="inline-form coupon-form">
          <input class="input" name="code" placeholder="کد تخفیف؛ مثلاً ASHOP10" value="${esc(state.coupon||"")}" aria-label="کد تخفیف">
          <button class="btn">اعمال کد</button></form>
        <p class="form-hint">کدهای فعال نمایشی: <bdi>ASHOP10</bdi>، <bdi>WELCOME5</bdi>، <bdi>STUDENT15</bdi></p>
      </section>
      ${summaryBox('<a class="btn btn-primary btn-block btn-buy" href="#/checkout">ادامه و ثبت سفارش</a>')}
      </div></main>${footer()}`;
  }
  function checkoutView() {
    if (!state.cart.length) { location.hash = "#/cart"; return ""; }
    const a = state.addresses[0] || {};
    const name = state.profile?.display_name || state.user?.displayName || "";
    return `${header()}<main class="container">
      <div class="breadcrumbs"><a href="#/">A-Shop</a> ${icon("chevron","icon icon-xs")} <a href="#/cart">سبد خرید</a> ${icon("chevron","icon icon-xs")} ثبت سفارش</div>
      <div class="steps">
        <span class="step step-done">${icon("check","icon icon-sm")} سبد خرید</span>
        <span class="step active"><span class="step-num">۲</span> اطلاعات ارسال و پرداخت</span>
        <span class="step"><span class="step-num">۳</span> ثبت نهایی</span></div>
      ${state.user?"":`<div class="panel notice-panel">${icon("user")}
        <span>برای ثبت سفارش واقعی وارد حساب شوید. <a href="#/auth">ورود یا ثبت‌نام</a>
        <small>(در حالت نمایشی محلی، سفارش مهمان هم ثبت می‌شود.)</small></span></div>`}
      <form id="checkout-form"><div class="two-col">
        <section class="panel checkout-panel"><h2 class="panel-title">${icon("pin")} نشانی و زمان ارسال</h2>
          <div class="form-grid">
            <label class="field"><span>نام گیرنده *</span><input class="input" name="recipient" required value="${esc(a.recipient||name)}"></label>
            <label class="field"><span>شماره موبایل *</span><input class="input" name="phone" required inputmode="tel" placeholder="0912..." value="${esc(a.phone||state.profile?.phone||"")}"></label>
            <label class="field"><span>استان</span><input class="input" name="province" value="${esc(a.province||"")}"></label>
            <label class="field"><span>شهر *</span><input class="input" name="city" required value="${esc(a.city||"")}"></label>
            <label class="field full"><span>نشانی کامل *</span><textarea class="input" name="address" required rows="2">${esc(a.address||"")}</textarea></label>
            <label class="field"><span>کد پستی</span><input class="input" name="postal" inputmode="numeric" value="${esc(a.postal_code||a.postal||"")}"></label>
            <label class="field"><span>زمان ارسال</span><select class="input" name="slot">
              <option>فردا، ساعت ۹ تا ۱۲</option><option>فردا، ساعت ۱۲ تا ۱۵</option>
              <option>فردا، ساعت ۱۵ تا ۱۸</option><option>پس‌فردا، ساعت ۹ تا ۱۲</option></select></label>
            <label class="field full"><span>توضیح سفارش</span><input class="input" name="note" placeholder="اختیاری"></label>
          </div>
          <h3 class="panel-subtitle">${icon("wallet")} روش پرداخت</h3><div class="form-grid">
            <label class="radio-card"><input type="radio" name="payment" value="on_delivery" checked>
              <span class="radio-icon">${icon("card")}</span>
              <span><b>پرداخت هنگام تحویل</b><small>نقدی یا کارت‌خوان نزد مأمور ارسال</small></span>
              <span class="radio-check">${icon("check","icon icon-sm")}</span></label>
            <label class="radio-card"><input type="radio" name="payment" value="store_contact">
              <span class="radio-icon">${icon("headset")}</span>
              <span><b>ثبت سفارش و تماس فروشگاه</b><small>کارشناس A-Shop برای هماهنگی تماس می‌گیرد</small></span>
              <span class="radio-check">${icon("check","icon icon-sm")}</span></label>
          </div>
          <h3 class="panel-subtitle">${icon("box")} کالاهای سفارش</h3>
          <div class="checkout-items">${state.cart.map(i=>{const p=productById(i.id);return p?`
            <div class="checkout-item"><a class="checkout-thumb" href="#/product/${p.id}">${visual(p)}</a>
            <span class="checkout-item-name"><bdi>${esc(p.name)}</bdi><small>تعداد: ${faNum(i.qty)}</small></span>
            <b>${money(p.price*i.qty)}</b></div>`:""}).join("")}</div>
        </section>
        ${summaryBox('<button class="btn btn-primary btn-block btn-buy" type="submit" id="place-order-btn">ثبت نهایی سفارش</button>')}
      </div></form></main>${footer()}`;
  }
  function successView(code) {
    const order = state.orders.find(o=>o.tracking_code===code || o.trackingCode===code);
    return `${header()}<main class="container"><section class="panel success-panel">
      <span class="success-icon">${icon("check")}</span>
      <h1>سفارش شما ثبت شد</h1>
      <p class="success-sub">از خرید شما سپاسگزاریم. کد پیگیری سفارش را نگه دارید:</p>
      <div class="tracking-code" dir="ltr">${esc(code)}</div>
      ${order?`<div class="success-rows">
        <div class="summary-row"><span>مبلغ سفارش</span><b>${money(order.total)}</b></div>
        <div class="summary-row"><span>روش پرداخت</span><b>${order.payment_method==="store_contact"?"تماس فروشگاه":"پرداخت هنگام تحویل"}</b></div></div>`:""}
      <p class="form-hint">وضعیت سفارش را در حساب کاربری دنبال کنید. برای پرداخت هنگام تحویل، مبلغ را آماده داشته باشید.</p>
      <div class="success-actions"><a class="btn btn-primary" href="#/account/orders">مشاهده سفارش‌ها</a>
      <a class="btn" href="#/">بازگشت به فروشگاه</a></div></section></main>${footer()}`;
  }

  /* ------------------------------------------------ auth & account */

  function authView() {
    if (state.user) { location.hash = "#/account"; return ""; }
    return `${header()}<main class="container">
    <section class="panel auth-wrap">
      <div class="auth-visual">${photo("hero-flatlay.webp","خرید کالای دیجیتال از A-Shop")}
        <div class="auth-visual-copy"><span class="logo-mark">A</span>
          <h2>خرید هوشمند کالای دیجیتال</h2>
          <p>گارانتی معتبر، ارسال سریع و پرداخت هنگام تحویل؛ بدون درگاه آنلاین.</p>
          <ul class="buy-trust buy-trust-light">
            <li>${icon("shield","icon icon-sm")} ضمانت اصالت کالا</li>
            <li>${icon("truck","icon icon-sm")} ارسال به سراسر ایران</li>
            <li>${icon("refresh","icon icon-sm")} ۷ روز مهلت بازگشت</li>
          </ul></div></div>
      <div class="auth-form-side">
        <div class="auth-head"><h1>ورود به A-Shop</h1>
        <p>برای خرید سریع‌تر، پیگیری سفارش و علاقه‌مندی‌ها وارد شوید.</p></div>
        <div class="tabs"><button class="active" data-action="auth-tab" data-tab="email">${icon("mail","icon icon-sm")} ایمیل و رمز</button>
        <button data-action="auth-tab" data-tab="otp">${icon("phone","icon icon-sm")} موبایل و کد پیامکی</button></div>
        <div id="auth-email">
          <form id="login-form"><label class="field"><span>ایمیل</span><input class="input" name="email" type="email" required dir="ltr" autocomplete="email"></label>
          <label class="field field-gap"><span>رمز عبور</span><input class="input" name="password" type="password" required minlength="6" dir="ltr" autocomplete="current-password"></label>
          <button class="btn btn-primary btn-block btn-buy field-gap">ورود</button></form>
          <div class="auth-divider"><span>حساب ندارید؟</span></div>
          <form id="signup-form"><h3 class="auth-subtitle">ساخت حساب جدید</h3>
          <label class="field"><span>نام و نام خانوادگی</span><input class="input" name="name" required autocomplete="name"></label>
          <label class="field field-gap"><span>ایمیل</span><input class="input" name="email" type="email" required dir="ltr" autocomplete="email"></label>
          <label class="field field-gap"><span>رمز عبور</span><input class="input" name="password" type="password" required minlength="8" dir="ltr" autocomplete="new-password"></label>
          <button class="btn btn-block field-gap">ثبت‌نام</button></form>
        </div>
        <div id="auth-otp" hidden>
          <form id="otp-send-form"><label class="field"><span>شماره موبایل</span>
          <input class="input" name="phone" required inputmode="tel" placeholder="09123456789" dir="ltr" autocomplete="tel"></label>
          <button class="btn btn-primary btn-block btn-buy field-gap">ارسال کد پیامکی</button>
          <p class="form-hint">در پلن رایگان، ماهانه ۱۰ پیامک OTP فعال است؛ برای ارائه، حساب آزمایشی آماده توصیه می‌شود.</p></form>
          <form id="otp-verify-form" hidden><label class="field"><span>کد ۶ رقمی</span>
          <input class="input input-otp" name="token" required inputmode="numeric" maxlength="6" dir="ltr" autocomplete="one-time-code"></label>
          <button class="btn btn-primary btn-block btn-buy field-gap">تأیید و ورود</button></form>
        </div>
        <div class="auth-divider"><span>یا</span></div>
        <button class="btn btn-block" data-action="demo-login">${icon("user","icon icon-sm")} ورود با حساب آزمایشی استاد</button>
        <p class="form-hint form-hint-center">حساب آزمایشی واقعی پس از اجرای SQL در پنل آریانت ساخته می‌شود؛ اگر بک‌اند در دسترس نباشد، ورود نمایشی محلی فعال می‌شود.</p>
      </div>
    </section></main>${footer()}`;
  }

  const ORDER_STATUS = {registered:["ثبت‌شده","amber"],confirmed:["تأییدشده",""],preparing:["در حال آماده‌سازی",""],shipped:["ارسال‌شده",""],delivered:["تحویل‌شده","green"],cancelled:["لغوشده","red"]};

  function accountView(tab="profile") {
    if (!state.user) { location.hash="#/auth"; return ""; }
    const name = state.profile?.display_name || state.user.displayName || "کاربر A-Shop";
    let body = "";
    if (tab==="orders") {
      body = `<h2 class="panel-title">${icon("box")} سفارش‌های من</h2>${state.orders.length?state.orders.map(o=>`<article class="order-card">
        <div class="order-head"><b dir="ltr">${esc(o.tracking_code||o.trackingCode)}</b>
        <span class="pill ${ORDER_STATUS[o.status]?.[1]||""}">${ORDER_STATUS[o.status]?.[0]||esc(o.status)}</span>
        <span class="order-total">${money(o.total)}</span></div>
        <div class="order-meta">${esc(o.created_at?new Date(o.created_at).toLocaleDateString("fa-IR"):"")} ·
        ${o.payment_method==="store_contact"?"تماس فروشگاه":"پرداخت هنگام تحویل"}</div>
        ${(o.items||o.order_items||[]).map(i=>{const p=productById(i.id);return `<div class="checkout-item">
          ${p?`<a class="checkout-thumb" href="#/product/${p.id}">${visual(p)}</a>`:""}
          <span class="checkout-item-name"><bdi>${esc(i.product_name||p?.name||i.id)}</bdi><small>تعداد: ${faNum(i.qty)}</small></span>
          <span>${money((i.unit_price||p?.price||0)*i.qty)}</span></div>`}).join("")}
      </article>`).join(""):`<div class="empty empty-inline"><span class="empty-icon">${icon("box")}</span>
        <h3>هنوز سفارشی ثبت نکرده‌اید</h3><p>اولین خریدتان را از تخفیف‌های امروز شروع کنید.</p>
        <a class="btn btn-primary" href="#/catalog">شروع خرید</a></div>`}`;
    } else if (tab==="favorites") {
      const items = state.favorites.map(productById).filter(Boolean);
      body = `<h2 class="panel-title">${icon("heart")} علاقه‌مندی‌ها</h2>${items.length
        ? `<div class="product-grid product-grid-account">${items.map(productCard).join("")}</div>`
        : `<div class="empty empty-inline"><span class="empty-icon">${icon("heart")}</span>
           <h3>لیست علاقه‌مندی‌ها خالی است</h3><p>با دکمه قلب روی هر کالا، آن را اینجا نگه دارید.</p>
           <a class="btn btn-primary" href="#/catalog">مشاهده کالاها</a></div>`}`;
    } else if (tab==="addresses") {
      body = `<h2 class="panel-title">${icon("pin")} نشانی‌ها</h2>${state.addresses.map(a=>`<article class="order-card address-card">
        <span class="address-icon">${icon("pin")}</span><span><b>${esc(a.recipient)}</b>
        <span class="address-line">${esc(a.province||"")}، ${esc(a.city)}، ${esc(a.address)}</span>
        <small>${esc(a.phone)} ${a.postal_code||a.postal?"· کد پستی "+esc(a.postal_code||a.postal):""}</small></span></article>`).join("")
        ||'<p class="form-hint">نشانی ذخیره‌شده‌ای ندارید؛ هنگام ثبت سفارش نشانی ذخیره می‌شود.</p>'}
        <h3 class="panel-subtitle">${icon("plus")} افزودن نشانی جدید</h3>
        <form id="address-form" class="form-grid">
        <label class="field"><span>گیرنده</span><input class="input" name="recipient" required></label>
        <label class="field"><span>موبایل</span><input class="input" name="phone" required></label>
        <label class="field"><span>استان</span><input class="input" name="province"></label>
        <label class="field"><span>شهر</span><input class="input" name="city" required></label>
        <label class="field full"><span>نشانی</span><input class="input" name="address" required></label>
        <button class="btn btn-primary">افزودن نشانی</button></form>`;
    } else {
      body = `<h2 class="panel-title">${icon("user")} پروفایل من</h2><form id="profile-form" class="form-grid">
        <label class="field"><span>نام نمایشی</span><input class="input" name="name" value="${esc(name)}"></label>
        <label class="field"><span>ایمیل</span><input class="input" value="${esc(state.profile?.email||state.user.email||"")}" disabled dir="ltr"></label>
        <label class="field"><span>موبایل</span><input class="input" name="phone" value="${esc(state.profile?.phone||state.user.phone||"")}"></label>
        <label class="field"><span>نوع حساب</span><input class="input" value="${isAdmin()?"مدیر فروشگاه":"مشتری"}" disabled></label>
        <button class="btn btn-primary">ذخیره تغییرات</button></form>
        <div class="admin-stats account-stats">
          <a class="stat" href="#/account/orders"><span class="stat-icon">${icon("box")}</span><b>${faNum(state.orders.length)}</b><span>سفارش</span></a>
          <a class="stat" href="#/account/favorites"><span class="stat-icon">${icon("heart")}</span><b>${faNum(state.favorites.length)}</b><span>علاقه‌مندی</span></a>
          <a class="stat" href="#/cart"><span class="stat-icon">${icon("cart")}</span><b>${faNum(cartCount())}</b><span>کالا در سبد</span></a></div>`;
    }
    return `${header()}<main class="container"><div class="breadcrumbs"><a href="#/">A-Shop</a> ${icon("chevron","icon icon-xs")} حساب کاربری</div>
      <div class="account-layout"><aside class="panel side-menu">
        <div class="account-who"><span class="avatar avatar-lg">${esc(String(name).trim().charAt(0)||"ک")}</span>
          <span><b>${esc(name)}</b><small dir="ltr">${esc(state.user.email||state.user.phone||"")}</small></span></div>
        <a class="${tab==="profile"?"active":""}" href="#/account">${icon("user")} پروفایل</a>
        <a class="${tab==="orders"?"active":""}" href="#/account/orders">${icon("box")} سفارش‌ها</a>
        <a class="${tab==="favorites"?"active":""}" href="#/account/favorites">${icon("heart")} علاقه‌مندی‌ها</a>
        <a class="${tab==="addresses"?"active":""}" href="#/account/addresses">${icon("pin")} نشانی‌ها</a>
        ${isAdmin()?`<a href="#/admin">${icon("grid")} پنل مدیریت</a>`:""}
        <button data-action="logout">${icon("x")} خروج از حساب</button></aside>
      <section class="panel account-panel">${body}</section></div></main>${footer()}`;
  }


  function guideView() {
    const posts=[
      ["راهنمای خرید گوشی در ۲۰۲۶","اول بودجه و اولویت را مشخص کنید: دوربین، باتری، نمایشگر یا قدرت پردازش. برای استفاده روزمره، میان‌رده‌های جدید معمولاً بهترین ارزش خرید را دارند؛ پرچم‌دارها برای دوربین و عملکرد طولانی‌مدت مناسب‌ترند.","mobile-phone-hand.webp","موبایل و تبلت"],
      ["لپ‌تاپ دانشجویی یا گیمینگ؟","دانشجو به وزن کم، باتری و SSD سریع نیاز دارد. لپ‌تاپ گیمینگ کارت گرافیک جدا و خنک‌کننده قوی‌تر دارد، اما سنگین‌تر است و باتری کوتاه‌تری دارد.","laptop-ultrabook-window.webp","لپ‌تاپ"],
      ["هدفون حذف نویز چطور کار می‌کند؟","میکروفون‌ها صدای محیط را می‌گیرند و موج مخالف تولید می‌کنند. کیفیت ANC، راحتی روی گوش و عمر باتری را هم‌زمان بررسی کنید.","audio-headphones-desk.webp","صدا"],
      ["خرید امن از فروشگاه اینترنتی","گارانتی، مهلت بازگشت، مشخصات دقیق و امکان پرداخت هنگام تحویل را بررسی کنید و کد پیگیری سفارش را نگه دارید.","hero-desk-topdown.webp","خرید امن"]];
    return `${header()}<main class="container"><div class="breadcrumbs"><a href="#/">A-Shop</a> ${icon("chevron","icon icon-xs")} راهنمای خرید</div>
      <div class="guide-hero"><div><span class="eyebrow eyebrow-dark">${icon("bolt","icon icon-sm")} مجله A-Shop</span>
      <h1>مجله و راهنمای خرید A-Shop</h1>
      <p>قبل از خرید، هوشمندانه‌تر انتخاب کنید؛ راهنماهای کوتاه و کاربردی برای کالای دیجیتال.</p></div>
      ${photo("hero-gadgets-minimal.webp","مجله و راهنمای خرید A-Shop","guide-hero-img")}</div>
      <div class="articles articles-guide">
      ${posts.map(p=>`<article class="article"><div class="article-art">${photo(p[2],p[0])}</div>
      <div class="article-body"><span class="pill">${p[3]}</span><h3>${p[0]}</h3><p>${p[1]}</p></div></article>`).join("")}</div>
      <div class="guide-cta panel"><div><h2>آماده خرید هستید؟</h2>
      <p>منتخب تخفیف‌های امروز را ببینید؛ پرداخت هنگام تحویل است.</p></div>
      <a class="btn btn-primary" href="#/catalog?discount=1">مشاهده پیشنهادهای شگفت‌انگیز ${icon("arrow","icon icon-sm")}</a></div>
    </main>${footer()}`;
  }

  /* ------------------------------------------------ admin */

  function adminView() {
    if (!isAdmin()) return `${header()}<main class="container"><section class="panel auth-wrap admin-gate">
      <span class="empty-icon">${icon("shield")}</span>
      <h1>پنل مدیریت A-Shop</h1><p>در حالت بک‌اند، فقط کاربری که در جدول profiles نقش admin دارد وارد می‌شود.
      برای نمایش کلاسی، حالت مدیریت محلی هم در دسترس است و داده‌هایش فقط در همین مرورگر ذخیره می‌شود.</p>
      <button class="btn btn-primary btn-block" data-action="demo-admin">ورود مدیر نمایشی محلی</button>
      <a class="btn btn-block" href="#/auth">ورود با حساب مدیر واقعی</a></section></main>${footer()}`;
    const revenue = state.orders.filter(o=>o.status!=="cancelled").reduce((s,o)=>s+Number(o.total||0),0);
    const low = state.products.filter(p=>p.stock<=5).length;
    const stats = [
      ["box", faNum(state.products.length), "محصول"],
      ["cart", faNum(state.orders.length), "سفارش"],
      ["chart", money(revenue), "فروش ثبت‌شده"],
      ["tag", faNum(low), "محصول کم‌موجود یا ناموجود"]
    ];
    return `${header()}<main class="container"><div class="breadcrumbs"><a href="#/">A-Shop</a> ${icon("chevron","icon icon-xs")} پنل مدیریت
      <span class="pill ${state.backend==="online"?"green":"amber"}">${state.backend==="online"?"بک‌اند متصل":"حالت نمایشی محلی"}</span></div>
      <h1 class="page-title">پنل مدیریت</h1>
      <div class="admin-stats">${stats.map(s=>`<div class="stat"><span class="stat-icon">${icon(s[0])}</span>
        <b>${s[1]}</b><span>${s[2]}</span></div>`).join("")}</div>
      <section class="panel content-panel"><div class="section-head"><div class="section-titles">
        <h2>مدیریت محصولات</h2><p>${faNum(state.products.length)} کالا در کاتالوگ</p></div>
        <button class="btn btn-primary btn-sm btn-head-action" data-action="admin-new-product">${icon("plus","icon icon-sm")} افزودن محصول</button></div>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>محصول</th><th>دسته</th><th>قیمت</th><th>موجودی</th><th>فروش</th><th>عملیات</th></tr></thead>
        <tbody>${state.products.map(p=>`<tr>
          <td><span class="table-product"><span class="table-thumb">${visual(p)}</span>
            <span><b><bdi>${esc(p.name)}</bdi></b><small><bdi>${esc(p.sku)}</bdi></small></span></span></td>
          <td>${esc(p.categoryName)}</td><td class="table-price">${money(p.price)}</td>
          <td><span class="pill ${p.stock===0?"red":p.stock<=5?"amber":"green"}">${faNum(p.stock)}</span></td>
          <td>${faNum(p.sold)}</td>
          <td><span class="table-actions">
            <button class="btn btn-sm" data-action="admin-edit-product" data-id="${p.id}">ویرایش</button>
            <button class="btn btn-sm btn-danger-ghost" data-action="admin-delete-product" data-id="${p.id}">حذف</button></span></td></tr>`).join("")}</tbody></table></div></section>
      <section class="panel content-panel"><div class="section-head"><div class="section-titles">
        <h2>مدیریت سفارش‌ها</h2><p>وضعیت هر سفارش را از همین‌جا تغییر دهید</p></div></div>
        ${state.orders.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>کد پیگیری</th><th>مبلغ</th><th>پرداخت</th><th>وضعیت</th></tr></thead>
        <tbody>${state.orders.map(o=>`<tr><td dir="ltr"><b>${esc(o.tracking_code||o.trackingCode)}</b></td><td class="table-price">${money(o.total)}</td>
          <td>${o.payment_method==="store_contact"?"تماس فروشگاه":"هنگام تحویل"}</td>
          <td><select class="input input-status" data-action-change="order-status" data-id="${esc(o.id||o.tracking_code||o.trackingCode)}" aria-label="وضعیت سفارش">
          ${Object.entries(ORDER_STATUS).map(([k,v])=>`<option value="${k}" ${o.status===k?"selected":""}>${v[0]}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table></div>`
        :`<div class="empty empty-inline"><span class="empty-icon">${icon("box")}</span>
          <h3>هنوز سفارشی ثبت نشده است</h3><p>سفارش‌های جدید اینجا نمایش داده می‌شوند.</p></div>`}</section>
      <section class="panel content-panel"><div class="section-head"><div class="section-titles">
        <h2>کدهای تخفیف</h2><p>کدهای فعال فروشگاه</p></div></div>
        <div class="chip-row">${state.coupons.map(c=>`<span class="chip chip-coupon" dir="ltr">${icon("tag","icon icon-sm")} ${esc(c.code)} · ${faNum(c.percent)}%</span>`).join("")}</div>
        <p class="form-hint">در حالت بک‌اند، کدها از جدول coupons خوانده می‌شوند و مدیر می‌تواند در پنل آریانت آن‌ها را تغییر دهد.</p>
        <button class="btn" data-action="reset-local-catalog">${icon("refresh","icon icon-sm")} بازنشانی کاتالوگ نمایشی محلی</button></section>
    </main>${footer()}`;
  }

  /* ------------------------------------------------ backend sync */
  function mapRemoteProduct(r) {
    const cat = state.categories.find(c=>c.id===r.category_id) || {};
    return { id:r.id, sku:r.sku||"", name:r.name, brand:r.brands?.name||r.brand_id||"", brandId:r.brand_id||"",
      category:r.category_id, categoryName:r.categories?.name||cat.name||"", price:Number(r.price),
      oldPrice:Number(r.old_price||r.price), discount:r.discount||0, rating:Number(r.rating||0),
      reviewsCount:r.reviews_count||0, stock:r.stock||0, sold:r.sold||0, warranty:r.warranty||"",
      seller:r.seller||"A-Shop", colors:r.colors||[], variants:r.variants||[], features:r.features||[],
      specs:r.specs||{}, description:r.description||"", tags:r.tags||[], amazing:Boolean(r.is_amazing),
      hue:r.hue??356, visual:r.visual||cat.visual||"accessory", isActive:r.is_active!==false };
  }
  async function loadBackend() {
    if (!API.configured()) { state.backend="fallback"; return; }
    try {
      const [products, coupons] = await Promise.all([
        API.rest.select("products","select=*,brands(name),categories(name)&is_active=eq.true&order=sold.desc&limit=500"),
        API.rest.select("coupons","select=*&is_active=eq.true").catch(()=>null)
      ]);
      if (Array.isArray(products) && products.length) {
        state.products = products.map(mapRemoteProduct);
        state.backend = "online";
        if (Array.isArray(coupons) && coupons.length)
          state.coupons = coupons.map(c=>({code:c.code,title:c.title,percent:c.percent,maxDiscount:Number(c.max_discount),minTotal:Number(c.min_total),isActive:c.is_active}));
      } else state.backend = "fallback";
    } catch (_) { state.backend = "fallback"; }
  }
  async function loadProfileAndSync() {
    if (!API.session) return;
    try {
      await API.ensureFreshSession();
      if (!API.session) return;
      const u = await API.auth.user();
      state.user = { id:u.id, email:u.email, phone:u.phone,
        displayName:u.user_metadata?.display_name || "" };
      state.demoUser = null; store.set("ashop_demo_user", null);
      let rows = await API.rest.select("profiles",`select=*&id=eq.${u.id}`);
      if (!rows.length) {
        rows = await API.rest.insert("profiles",{id:u.id,display_name:state.user.displayName,email:u.email||null,phone:u.phone||null});
      }
      state.profile = rows[0] || null;
      await syncUserData();
      if (state.profile && state.profile.role === "admin") {
        try {
          const all = await API.rest.select("orders","select=*,order_items(*)&order=created_at.desc&limit=200");
          if (Array.isArray(all)) { state.orders = all; persistLocal(); }
        } catch (_) {}
      }
    } catch (e) { console.warn("profile sync", e); }
  }
  async function syncUserData() {
    if (!isBackendUser()) return;
    const uid = API.userId;
    try {
      // Merge local cart/favorites into backend, then read the merged state back.
      if (state.cart.length)
        await API.rest.upsert("cart_items", state.cart.map(i=>({user_id:uid,product_id:i.id,variant:i.variant||"",qty:i.qty})), "user_id,product_id,variant");
      if (state.favorites.length)
        await API.rest.upsert("favorites", state.favorites.map(id=>({user_id:uid,product_id:id})), "user_id,product_id");
      const [cart,favs,orders,addresses] = await Promise.all([
        API.rest.select("cart_items",`select=*&user_id=eq.${uid}`),
        API.rest.select("favorites",`select=*&user_id=eq.${uid}`),
        API.rest.select("orders",`select=*,order_items(*)&user_id=eq.${uid}&order=created_at.desc`),
        API.rest.select("addresses",`select=*&user_id=eq.${uid}&order=created_at.desc`)
      ]);
      state.cart = cart.map(i=>({id:i.product_id,variant:i.variant,qty:i.qty}));
      state.favorites = favs.map(i=>i.product_id);
      if (orders.length || state.backend==="online") state.orders = orders;
      if (addresses.length) state.addresses = addresses;
      persistLocal();
    } catch (e) { console.warn("user sync", e); }
  }
  async function syncCartItem(item) {
    if (!isBackendUser()) return;
    try {
      if (item.qty <= 0) await API.rest.remove("cart_items",
        `user_id=eq.${API.userId}&product_id=eq.${encodeURIComponent(item.id)}&variant=eq.${encodeURIComponent(item.variant||"")}`);
      else await API.rest.upsert("cart_items",
        {user_id:API.userId,product_id:item.id,variant:item.variant||"",qty:item.qty}, "user_id,product_id,variant");
    } catch (_) { toast("سبد در همین دستگاه ذخیره شد؛ همگام‌سازی سرور انجام نشد.","error"); }
  }
  async function loadRemoteReviews(productId) {
    if (state.backend!=="online") return;
    try {
      const rows = await API.rest.select("reviews",
        `select=*&product_id=eq.${encodeURIComponent(productId)}&order=created_at.desc&limit=50`);
      state.remoteReviews = state.remoteReviews || {};
      state.remoteReviews[productId] = rows;
      if (location.hash.startsWith("#/product/")) render(false);
    } catch (_) {}
  }

  /* ------------------------------------------------ actions */

  function openCartDrawer() {
    const t = cartTotals();
    $("#overlay-root").innerHTML = `<div class="drawer-backdrop" data-action="close-overlay"></div>
    <aside class="drawer" aria-label="سبد خرید"><div class="drawer-head">
      <b>${icon("cart")} سبد خرید <span class="drawer-count">${faNum(cartCount())} کالا</span></b>
      <button class="icon-btn" data-action="close-overlay" aria-label="بستن">${icon("x")}</button></div>
      <div class="drawer-body">${state.cart.length?state.cart.map(i=>{const p=productById(i.id);return p?`
        <div class="drawer-item"><a class="drawer-thumb" href="#/product/${p.id}" data-action="close-overlay">${visual(p)}</a>
          <span class="drawer-item-info"><a href="#/product/${p.id}" data-action="close-overlay"><bdi>${esc(p.name)}</bdi></a>
          <small>${faNum(i.qty)} × ${money(p.price)}</small>
          <button class="btn btn-ghost btn-sm drawer-remove" data-action="remove-cart" data-id="${p.id}" data-variant="${esc(i.variant)}">${icon("trash","icon icon-sm")} حذف</button></span>
          <b>${money(p.price*i.qty)}</b></div>`:""}).join("")
        :`<div class="empty empty-inline"><span class="empty-icon">${icon("cart")}</span>
          <h3>سبد خرید خالی است</h3><p>هنوز کالایی به سبد اضافه نکرده‌اید.</p></div>`}</div>
      <div class="drawer-foot"><div class="summary-row total"><span>مبلغ قابل پرداخت</span><span>${money(t.total)}</span></div>
      <a class="btn btn-primary btn-block btn-buy" href="#/checkout" data-action="close-overlay">ثبت سفارش</a>
      <a class="btn btn-block drawer-view" href="#/cart" data-action="close-overlay">مشاهده سبد</a></div></aside>`;
  }

  function closeOverlay(){ $("#overlay-root").innerHTML=""; }
  function addToCart(id) {
    const p = productById(id); if (!p || p.stock===0) return;
    const variant = location.hash.startsWith("#/product/") ? (state.selectedVariant||p.variants[0]||"") : (p.variants[0]||"");
    let item = state.cart.find(i=>i.id===id && i.variant===variant);
    if (!item) { item={id,variant,qty:0}; state.cart.push(item); }
    if (item.qty >= Math.min(10,p.stock)) { toast("حداکثر تعداد قابل سفارش همین است.","error"); return; }
    item.qty++; persistLocal(); syncCartItem(item);
    toast("به سبد خرید اضافه شد.","success"); render(false); openCartDrawer();
  }
  async function placeOrder(form) {
    const fd = new FormData(form);
    const address = { recipient:fd.get("recipient"), phone:fd.get("phone"), province:fd.get("province"),
      city:fd.get("city"), address:fd.get("address"), postal_code:fd.get("postal") };
    const payment = fd.get("payment"), slot = fd.get("slot"), note = fd.get("note");
    const btn = $("#place-order-btn"); btn.disabled=true; btn.textContent="در حال ثبت سفارش…";
    try {
      if (state.backend==="online" && !isBackendUser() && !state.demoUser) {
        btn.disabled=false; btn.textContent="ثبت نهایی سفارش";
        toast("برای ثبت سفارش واقعی ابتدا وارد حساب شوید.","error");
        location.hash="#/auth"; return;
      }
      if (isBackendUser() && state.backend==="online") {
        const result = await API.rest.rpc("place_order", {
          p_items: state.cart.map(i=>({product_id:i.id,variant:i.variant||"",qty:i.qty})),
          p_address: address, p_payment_method: payment, p_delivery_slot: slot,
          p_coupon_code: state.coupon || null, p_note: note || null
        });
        const order = Array.isArray(result)?result[0]:result;
        state.orders.unshift({id:order.order_id,tracking_code:order.tracking_code,status:order.status||"registered",
          payment_method:payment,total:Number(order.total),created_at:new Date().toISOString(),
          items:state.cart.map(i=>({id:i.id,qty:i.qty,unit_price:productById(i.id)?.price||0}))});
        state.cart=[]; state.coupon=null; persistLocal();
        await loadBackend(); await syncUserData();
        location.hash = "#/success/"+encodeURIComponent(order.tracking_code);
      } else {
        const t = cartTotals();
        const code = "AS-"+new Date().toISOString().slice(2,10).replaceAll("-","")+"-"+
          Math.random().toString(36).slice(2,8).toUpperCase();
        state.cart.forEach(i=>{const p=productById(i.id); if(p){p.stock=Math.max(0,p.stock-i.qty);p.sold+=i.qty;}});
        store.set("ashop_local_catalog", state.products);
        state.orders.unshift({id:code,tracking_code:code,status:"registered",payment_method:payment,
          total:t.total,created_at:new Date().toISOString(),address,delivery_slot:slot,
          items:state.cart.map(i=>({id:i.id,qty:i.qty,unit_price:productById(i.id)?.price||0}))});
        if (!state.addresses.length) state.addresses=[address];
        state.cart=[]; state.coupon=null; persistLocal();
        location.hash = "#/success/"+encodeURIComponent(code);
      }
    } catch (e) {
      btn.disabled=false; btn.textContent="ثبت نهایی سفارش";
      toast("ثبت سفارش انجام نشد: "+friendlyError(e),"error");
    }
  }
  function friendlyError(e) {
    const m = String(e?.message||e||"");
    if (m.includes("out_of_stock")) return "موجودی یکی از کالاها کافی نیست.";
    if (m.includes("login_required")) return "ابتدا وارد حساب شوید.";
    if (m.includes("invalid_credentials")) return "ایمیل یا رمز عبور نادرست است.";
    if (m.includes("email_not_confirmed")) return "ایمیل شما هنوز تأیید نشده است.";
    if (m.includes("user_already_exists")) return "با این ایمیل قبلاً حساب ساخته شده است.";
    if (m.includes("otp")||m.includes("token")) return "کد تأیید نادرست یا منقضی شده است.";
    return m || "خطای ناشناخته";
  }

  function productFormModal(p) {
    const isNew = !p;
    p = p || {id:"",name:"",brand:"",category:"mobile",price:1000000,oldPrice:1000000,discount:0,stock:10,rating:4.5,sold:0};
    $("#overlay-root").innerHTML = `<div class="modal"><form class="modal-card" id="admin-product-form" data-id="${esc(p.id)}">
      <div class="modal-head"><h2>${isNew?"افزودن محصول":"ویرایش محصول"}</h2>
      <button class="icon-btn" type="button" data-action="close-overlay" aria-label="بستن">${icon("x")}</button></div>
      <div class="form-grid">
      <label class="field full"><span>نام محصول</span><input class="input" name="name" required value="${esc(p.name)}"></label>
      <label class="field"><span>برند</span><input class="input" name="brand" required value="${esc(p.brand)}"></label>
      <label class="field"><span>دسته</span><select class="input" name="category">
        ${state.categories.map(c=>`<option value="${c.id}" ${p.category===c.id?"selected":""}>${esc(c.name)}</option>`).join("")}</select></label>
      <label class="field"><span>قیمت (تومان)</span><input class="input" name="price" type="number" min="0" required value="${p.price}"></label>
      <label class="field"><span>قیمت قبل از تخفیف</span><input class="input" name="oldPrice" type="number" min="0" value="${p.oldPrice}"></label>
      <label class="field"><span>موجودی</span><input class="input" name="stock" type="number" min="0" required value="${p.stock}"></label>
      <label class="field"><span>امتیاز</span><input class="input" name="rating" type="number" min="0" max="5" step="0.1" value="${p.rating}"></label>
      </div><div class="modal-actions">
      <button class="btn btn-primary modal-action-main">ذخیره محصول</button>
      <button class="btn" type="button" data-action="close-overlay">انصراف</button></div></form></div>`;
  }

  async function saveAdminProduct(form) {
    const fd = new FormData(form), oldId = form.dataset.id;
    const price=+fd.get("price"), oldPrice=+fd.get("oldPrice")||price;
    const discount = oldPrice>price ? Math.round((1-price/oldPrice)*100) : 0;
    const cat = state.categories.find(c=>c.id===fd.get("category"));
    const slug = (fd.get("name")||"product").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"") || ("product-"+Date.now());
    const base = oldId ? productById(oldId) : null;
    const p = Object.assign({}, base || {sku:"AS-"+Date.now().toString().slice(-6),reviewsCount:0,sold:0,
      warranty:"گارانتی ۱۲ ماهه معتبر",seller:"A-Shop",colors:["مشکی"],variants:["نسخه استاندارد"],
      features:["ضمانت اصالت کالا"],specs:{},description:"",tags:[],amazing:discount>=14,hue:cat.hue,visual:cat.visual,isActive:true},
      {id:oldId||slug,name:fd.get("name"),brand:fd.get("brand"),
       brandId:(fd.get("brand")||"").toLowerCase().replace(/[^a-z0-9]+/g,"-"),
       category:cat.id,categoryName:cat.name,price,oldPrice,discount,stock:+fd.get("stock"),rating:+fd.get("rating")});
    try {
      if (state.backend==="online" && !isBackendUser() && !state.demoUser) {
        toast("برای مدیریت واقعی ابتدا وارد حساب مدیر شوید.","error");
        location.hash="#/auth"; return;
      }
      if (isBackendUser() && state.backend==="online") {
        await API.rest.upsert("brands",{id:p.brandId,name:p.brand},"id");
        await API.rest.upsert("products",{id:p.id,sku:p.sku,name:p.name,brand_id:p.brandId,category_id:p.category,
          price:p.price,old_price:p.oldPrice,discount:p.discount,rating:p.rating,reviews_count:p.reviewsCount,
          stock:p.stock,sold:p.sold,warranty:p.warranty,seller:p.seller,colors:p.colors,variants:p.variants,
          features:p.features,specs:p.specs,description:p.description,tags:p.tags,is_amazing:p.amazing,
          hue:p.hue,visual:p.visual,is_active:true},"id");
        await loadBackend();
      } else {
        const ix = state.products.findIndex(x=>x.id===p.id);
        if (ix>=0) state.products[ix]=p; else state.products.unshift(p);
        store.set("ashop_local_catalog",state.products);
      }
      closeOverlay(); toast("محصول ذخیره شد.","success"); render(false);
    } catch(e){ toast("ذخیره محصول انجام نشد: "+friendlyError(e),"error"); }
  }

  document.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-action]"); if (!el) return;
    const a = el.dataset.action, id = el.dataset.id;
    if (a==="open-cart") openCartDrawer();
    else if (a==="close-overlay") closeOverlay();
    else if (a==="add-cart") addToCart(id);
    else if (a==="toggle-fav") {
      const on = state.favorites.includes(id);
      state.favorites = on ? state.favorites.filter(x=>x!==id) : [...state.favorites,id];
      persistLocal();
      if (isBackendUser()) { try {
        if (on) await API.rest.remove("favorites",`user_id=eq.${API.userId}&product_id=eq.${encodeURIComponent(id)}`);
        else await API.rest.upsert("favorites",{user_id:API.userId,product_id:id},"user_id,product_id");
      } catch(_){} }
      toast(on?"از علاقه‌مندی‌ها حذف شد.":"به علاقه‌مندی‌ها اضافه شد.","success"); render(false);
    }
    else if (a==="toggle-compare") {
      if (state.compare.includes(id)) state.compare=state.compare.filter(x=>x!==id);
      else if (state.compare.length>=3) { toast("حداکثر سه کالا قابل مقایسه است.","error"); return; }
      else state.compare.push(id);
      persistLocal(); render(false);
    }
    else if (a==="clear-compare") { state.compare=[]; persistLocal(); render(false); }
    else if (a==="show-compare") {
      const items=state.compare.map(productById).filter(Boolean);
      $("#overlay-root").innerHTML=`<div class="modal"><div class="modal-card modal-card-wide">
        <div class="modal-head"><h2>${icon("scale")} مقایسه کالاها</h2>
        <button class="icon-btn" data-action="close-overlay" aria-label="بستن">${icon("x")}</button></div>
        <div class="table-wrap"><table class="data-table compare-table"><thead><tr><th>ویژگی</th>${items.map(p=>`<th>
          <span class="compare-head"><span class="compare-thumb">${visual(p)}</span>
          <a href="#/product/${p.id}" data-action="close-overlay"><bdi>${esc(p.name)}</bdi></a></span></th>`).join("")}</tr></thead>
        <tbody>${[["قیمت",p=>money(p.price)],["امتیاز",p=>faNum(p.rating)],["موجودی",p=>faNum(p.stock)],
          ["گارانتی",p=>p.warranty],["ویژگی شاخص",p=>p.features[0]||""]].map(row=>
          `<tr><th>${row[0]}</th>${items.map(p=>`<td>${esc(row[1](p))}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div></div>`;
    }
    else if (a==="share") {
      const url=location.href;
      try { if (navigator.share) await navigator.share({title:productById(id)?.name,url});
        else { await navigator.clipboard.writeText(url); toast("لینک محصول کپی شد.","success"); } } catch(_){}
    }
    else if (a==="gallery") { state.galleryIndex=+el.dataset.index; render(false); }
    else if (a==="variant") { state.selectedVariant=el.dataset.value; render(false); }
    else if (a==="color") { state.selectedColor=el.dataset.value; render(false); }
    else if (a==="hero") { state.heroIndex=+el.dataset.index; render(false); }
    else if (a==="sort") { state.catalog.sort=el.dataset.sort; render(false); }
    else if (a==="apply-filters") {
      state.catalog.cat = $('input[name="f-cat"]:checked')?.value || "";
      state.catalog.brands = $$('input[name="f-brand"]:checked').map(x=>x.value);
      state.catalog.min=$("#f-min").value; state.catalog.max=$("#f-max").value;
      state.catalog.stock=$("#f-stock").checked; state.catalog.discount=$("#f-discount").checked;
      state.catalog.rating=$("#f-rating").checked?4.5:0; render(false);
    }
    else if (a==="clear-filters") {
      state.catalog={q:"",cat:"",brands:[],min:"",max:"",stock:false,discount:false,rating:0,sort:"popular"};
      location.hash="#/catalog"; render(false);
    }
    else if (a==="qty") {
      const item=state.cart.find(i=>i.id===id && i.variant===el.dataset.variant); if(!item)return;
      const p=productById(id); item.qty=Math.max(0,Math.min(Math.min(10,p?.stock||10),item.qty+ +el.dataset.delta));
      if(item.qty===0) state.cart=state.cart.filter(i=>i!==item);
      persistLocal(); syncCartItem(item); render(false);
    }
    else if (a==="remove-cart") {
      const item=state.cart.find(i=>i.id===id && i.variant===el.dataset.variant);
      state.cart=state.cart.filter(i=>i!==item); persistLocal();
      if(item) syncCartItem({...item,qty:0}); render(false);
    }
    else if (a==="save-later") {
      if(!state.favorites.includes(id)) state.favorites.push(id);
      const item=state.cart.find(i=>i.id===id && i.variant===el.dataset.variant);
      state.cart=state.cart.filter(i=>i!==item); persistLocal();
      if(item) syncCartItem({...item,qty:0}); toast("به علاقه‌مندی‌ها منتقل شد.","success"); render(false);
    }
    else if (a==="auth-tab") {
      $$("[data-action='auth-tab']").forEach(b=>b.classList.toggle("active",b===el));
      $("#auth-email").hidden = el.dataset.tab!=="email";
      $("#auth-otp").hidden = el.dataset.tab!=="otp";
    }
    else if (a==="demo-login") {
      try {
        await API.auth.signIn("demo@a-shop.ir","Demo1234");
        await loadProfileAndSync(); toast("با حساب آزمایشی وارد شدید.","success"); location.hash="#/account";
      } catch(_) {
        state.demoUser={id:"demo-user",email:"demo@a-shop.ir",displayName:"کاربر آزمایشی",role:"customer"};
        state.user=state.demoUser; store.set("ashop_demo_user",state.demoUser);
        toast("حساب آزمایشی محلی فعال شد.","success"); location.hash="#/account";
      }
    }
    else if (a==="demo-admin") {
      state.demoUser={id:"demo-admin",email:"admin@a-shop.ir",displayName:"مدیر نمایشی",role:"admin"};
      state.user=state.demoUser; store.set("ashop_demo_user",state.demoUser); render(false);
    }
    else if (a==="logout") {
      await API.auth.signOut();
      state.user=null; state.profile=null; state.demoUser=null; store.set("ashop_demo_user",null);
      toast("از حساب خارج شدید.","success"); location.hash="#/";
    }
    else if (a==="write-review") {
      if(!state.user){toast("برای ثبت دیدگاه وارد شوید.","error");location.hash="#/auth";return;}
      $("#overlay-root").innerHTML=`<div class="modal"><form class="modal-card" id="review-form" data-id="${id}">
        <div class="modal-head"><h2>${icon("star")} ثبت دیدگاه</h2>
        <button class="icon-btn" type="button" data-action="close-overlay" aria-label="بستن">${icon("x")}</button></div>
        <label class="field"><span>امتیاز</span><select class="input" name="rating">
        <option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label>
        <label class="field field-gap"><span>عنوان</span><input class="input" name="title" required></label>
        <label class="field field-gap"><span>متن دیدگاه</span><textarea class="input" name="body" required rows="4"></textarea></label>
        <div class="modal-actions"><button class="btn btn-primary modal-action-main">ثبت دیدگاه</button>
        <button class="btn" type="button" data-action="close-overlay">انصراف</button></div></form></div>`;
    }
    else if (a==="admin-new-product") productFormModal(null);
    else if (a==="admin-edit-product") productFormModal(productById(id));
    else if (a==="admin-delete-product") {
      if(!confirm("این محصول حذف/غیرفعال شود؟"))return;
      try{
        if(isBackendUser()&&state.backend==="online"){
          await API.rest.update("products",`id=eq.${encodeURIComponent(id)}`,{is_active:false});
          await loadBackend();
        } else {
          state.products=state.products.filter(p=>p.id!==id);
          store.set("ashop_local_catalog",state.products);
        }
        toast("محصول حذف شد.","success"); render(false);
      }catch(err){toast(friendlyError(err),"error");}
    }
    else if (a==="reset-local-catalog") {
      localStorage.removeItem("ashop_local_catalog");
      state.products=structuredClone(DATA.products); toast("کاتالوگ نمایشی بازنشانی شد.","success"); render(false);
    }
  });
  document.addEventListener("change", async (e) => {
    const el=e.target.closest("[data-action-change]"); if(!el)return;
    if(el.dataset.actionChange==="order-status"){
      const order=state.orders.find(o=>(o.id||o.tracking_code||o.trackingCode)===el.dataset.id);
      try{
        if(isBackendUser()&&state.backend==="online"&&order?.id)
          await API.rest.update("orders",`id=eq.${order.id}`,{status:el.value});
        if(order)order.status=el.value; persistLocal(); toast("وضعیت سفارش به‌روزرسانی شد.","success");
      }catch(err){toast(friendlyError(err),"error");render(false);}
    }
  });
  document.addEventListener("submit", async (e) => {
    const form=e.target; e.preventDefault();
    const fd=new FormData(form);
    try{
      if(form.id==="search-form"){
        state.catalog.q=$("#search-input").value.trim();
        location.hash="#/catalog?q="+encodeURIComponent(state.catalog.q); render(false);
      } else if(form.id==="coupon-form"){
        const code=String(fd.get("code")||"").trim().toUpperCase();
        const c=state.coupons.find(x=>x.code===code&&x.isActive);
        if(!c){toast("کد تخفیف معتبر نیست.","error");return;}
        if(cartTotals().subtotal<c.minTotal){toast("مبلغ سبد برای این کد کافی نیست.","error");return;}
        state.coupon=code; persistLocal(); toast("کد تخفیف اعمال شد.","success"); render(false);
      } else if(form.id==="checkout-form") await placeOrder(form);
      else if(form.id==="login-form"){
        await API.auth.signIn(fd.get("email"),fd.get("password"));
        await loadProfileAndSync(); toast("خوش آمدید.","success"); location.hash="#/account";
      } else if(form.id==="signup-form"){
        const data=await API.auth.signUp(fd.get("email"),fd.get("password"),fd.get("name"));
        if(data?.access_token){await loadProfileAndSync();toast("حساب شما ساخته شد.","success");location.hash="#/account";}
        else toast("حساب ساخته شد؛ لینک تأیید به ایمیل شما ارسال شد.","success");
      } else if(form.id==="otp-send-form"){
        state.otpPhone=String(fd.get("phone")).trim();
        await API.auth.sendOtp(state.otpPhone);
        $("#otp-send-form").hidden=true; $("#otp-verify-form").hidden=false;
        toast("کد پیامکی ارسال شد.","success");
      } else if(form.id==="otp-verify-form"){
        await API.auth.verifyOtp(state.otpPhone,fd.get("token"));
        await loadProfileAndSync(); toast("خوش آمدید.","success"); location.hash="#/account";
      } else if(form.id==="profile-form"){
        const name=fd.get("name"), phone=fd.get("phone");
        if(isBackendUser()){
          const rows=await API.rest.update("profiles",`id=eq.${API.userId}`,{display_name:name,phone});
          state.profile=rows[0]||state.profile;
        } else if(state.demoUser){state.demoUser.displayName=name;state.user=state.demoUser;store.set("ashop_demo_user",state.demoUser);}
        toast("پروفایل ذخیره شد.","success"); render(false);
      } else if(form.id==="address-form"){
        const addr={recipient:fd.get("recipient"),phone:fd.get("phone"),province:fd.get("province"),
          city:fd.get("city"),address:fd.get("address")};
        if(isBackendUser()){
          const rows=await API.rest.insert("addresses",{...addr,user_id:API.userId});
          state.addresses.unshift(rows[0]);
        } else state.addresses.unshift(addr);
        persistLocal(); toast("نشانی ذخیره شد.","success"); render(false);
      } else if(form.id==="review-form"){
        const review={productId:form.dataset.id,displayName:state.profile?.display_name||state.user.displayName||"کاربر A-Shop",
          rating:+fd.get("rating"),title:fd.get("title"),body:fd.get("body"),verified:true,helpful:0};
        if(isBackendUser()&&state.backend==="online"){
          await API.rest.insert("reviews",{product_id:review.productId,user_id:API.userId,
            display_name:review.displayName,rating:review.rating,title:review.title,body:review.body,verified:true});
          state.remoteReviews=state.remoteReviews||{};
          state.remoteReviews[review.productId]=[review,...(state.remoteReviews[review.productId]||[])];
        } else {
          DATA.reviews.unshift(review);
          state.remoteReviews=state.remoteReviews||{};
          state.remoteReviews[review.productId]=[review,...reviewsFor(productById(review.productId))];
        }
        closeOverlay(); toast("دیدگاه شما ثبت شد.","success"); render(false);
      } else if(form.id==="question-form"){
        const q=fd.get("question");
        if(isBackendUser()&&state.backend==="online"){
          await API.rest.insert("questions",{product_id:form.dataset.id,user_id:API.userId,
            display_name:state.profile?.display_name||"کاربر A-Shop",question:q});
        }
        form.reset(); toast("پرسش شما ثبت شد و پس از پاسخ نمایش داده می‌شود.","success");
      } else if(form.id==="admin-product-form") await saveAdminProduct(form);
    }catch(err){ toast(friendlyError(err),"error"); }
  });
  document.addEventListener("input", (e) => {
    if(e.target.id!=="search-input")return;
    const q=e.target.value.trim().toLowerCase(), box=$("#search-suggest");
    if(!box)return;
    if(q.length<2){box.innerHTML="";return;}
    const hits=state.products.filter(p=>(p.name+" "+p.brand).toLowerCase().includes(q)).slice(0,6);
    box.innerHTML=`<div class="search-suggest">${hits.length
      ? `<div class="suggest-title">${icon("search","icon icon-sm")} نتایج جستجو</div>` + hits.map(p=>
        `<a class="suggest-item" href="#/product/${p.id}"><span class="suggest-thumb">${visual(p)}</span>
         <span class="suggest-info"><bdi>${esc(p.name)}</bdi><small>${esc(p.categoryName)}</small></span>
         <span class="suggest-price">${money(p.price)}</span></a>`).join("")
      : '<div class="suggest-empty">نتیجه‌ای پیدا نشد</div>'}</div>`;
  });

  /* ------------------------------------------------ router */
  function parseHash(){
    const raw=(location.hash||"#/").replace(/^#/,"");
    const [path,query]=raw.split("?");
    return {parts:path.split("/").filter(Boolean),params:new URLSearchParams(query||"")};
  }
  function render(scroll=true){
    const {parts,params}=parseHash();
    let html="";
    if(parts.length===0) html=homeView();
    else if(parts[0]==="catalog"){
      if(![...params.keys()].length)
        state.catalog={q:"",cat:"",brands:[],min:"",max:"",stock:false,discount:false,rating:0,sort:"popular"};
      if(params.has("cat"))state.catalog.cat=params.get("cat")||"";
      if(params.has("q"))state.catalog.q=params.get("q")||"";
      if(params.has("brand"))state.catalog.brands=[params.get("brand")];
      if(params.has("discount"))state.catalog.discount=params.get("discount")==="1";
      if(params.has("sort"))state.catalog.sort=params.get("sort");
      html=catalogView();
    }
    else if(parts[0]==="product"){
      if(state.currentProduct!==parts[1]){state.currentProduct=parts[1];state.galleryIndex=0;state.selectedVariant="";state.selectedColor="";loadRemoteReviews(parts[1]);}
      html=productView(parts[1]);
    }
    else if(parts[0]==="cart")html=cartView();
    else if(parts[0]==="checkout")html=checkoutView();
    else if(parts[0]==="success")html=successView(decodeURIComponent(parts[1]||""));
    else if(parts[0]==="auth")html=authView();
    else if(parts[0]==="account")html=accountView(parts[1]||"profile");
    else if(parts[0]==="admin")html=adminView();
    else if(parts[0]==="guide")html=guideView();
    else html=`${header()}<main class="container"><div class="empty panel empty-page">
      <div class="not-found-code" dir="ltr">404</div>
      <h1>صفحه پیدا نشد</h1><p>نشانی واردشده وجود ندارد یا جابه‌جا شده است.</p>
      <a class="btn btn-primary" href="#/">${icon("home","icon icon-sm")} بازگشت به خانه</a></div></main>${footer()}`;
    $("#app").innerHTML=html;
    if(scroll)window.scrollTo({top:0,behavior:"instant"});
    tickCountdown();
  }
  function tickCountdown(){
    const el=$("#countdown"); if(!el)return;
    const now=new Date(), end=new Date(now); end.setHours(23,59,59,999);
    let s=Math.max(0,Math.floor((end-now)/1000));
    const h=String(Math.floor(s/3600)).padStart(2,"0"),m=String(Math.floor(s%3600/60)).padStart(2,"0"),ss=String(s%60).padStart(2,"0");
    el.innerHTML=`<span>${faNum(h)}</span>:<span>${faNum(m)}</span>:<span>${faNum(ss)}</span>`;
  }
  setInterval(tickCountdown,1000);
  setInterval(()=>{
    if((location.hash===""||location.hash==="#/") && !document.hidden &&
       !(document.activeElement && document.activeElement.id==="search-input")){
      state.heroIndex=(state.heroIndex+1)%3; render(false);
    }
  },6000);
  window.addEventListener("hashchange",()=>{closeOverlay();render(true);});

  (async function init(){
    render(true);
    await loadBackend();
    await loadProfileAndSync();
    render(false);
  })();
})();
