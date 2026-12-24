/* A-Shop visuals — local product photos with a generated SVG illustration
   underneath: if a photo ever fails to load, the img removes itself and the
   illustration shows through. Mapping keys by product id so the same visuals
   apply when the catalog comes from the backend. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const { esc } = A.utils;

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
    mobile: "mobile-phone-hand.webp", laptop: "laptop-macbook-desk.webp",
    audio: "audio-headphones-yellow.webp", watch: "watch-black-product.webp",
    gaming: "gaming-ps5.webp", camera: "camera-canon-white.webp", accessory: "accessory-mouse.webp"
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

  /* variant 0 = product's own photo; 1..3 borrow sibling photos of same category */
  function visual(p, variant = 0) {
    if (!p) return "";
    let file = PRODUCT_IMG[p.id] || CATEGORY_IMG[p.category] || "";
    if (variant > 0) {
      const pool = [...new Set(A.state.products
        .filter((x) => x.category === p.category)
        .map((x) => PRODUCT_IMG[x.id])
        .filter((f) => f && f !== file))];
      if (pool.length) file = pool[(variant - 1) % pool.length];
    }
    const label = variant === 0 ? p.brand : variant === 1 ? "نمای نزدیک" : variant === 2 ? "جزئیات محصول" : "بسته‌بندی A-Shop";
    const svg = deviceShape(p.visual, (p.hue + variant * 38) % 360, label);
    if (!file) return `<span class="ph"><span class="ph-fallback">${svg}</span></span>`;
    return `<span class="ph"><span class="ph-fallback">${svg}</span>` +
      `<img src="${imgSrc(file)}" alt="${esc(p.name)}" loading="lazy" decoding="async" onerror="this.remove()"></span>`;
  }

  const photo = (file, alt, cls = "") =>
    `<img class="${cls}" src="${imgSrc(file)}" alt="${esc(alt)}" loading="lazy" decoding="async" onerror="this.remove()">`;

  A.visuals = { PRODUCT_IMG, CATEGORY_IMG, imgSrc, deviceShape, visual, photo };
})();
