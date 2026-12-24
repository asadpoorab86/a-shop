/* A-Shop actions — single delegated listeners (click/submit/change/input/keydown)
   dispatching to a handler registry. No inline JS in templates. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const S = A.state;
  const { $, $$, toast, overlay } = A.dom;
  const { esc } = A.utils;
  const icon = A.icon;
  const API = window.AShopAPI;

  /* ------------------------------------------------ helpers */
  function friendlyError(e) {
    const m = String(e?.message || e || "");
    if (m.includes("out_of_stock")) return "موجودی یکی از کالاها کافی نیست.";
    if (m.includes("login_required")) return "ابتدا وارد حساب شوید.";
    if (m.includes("invalid_credentials")) return "ایمیل یا رمز عبور نادرست است.";
    if (m.includes("email_not_confirmed")) return "ایمیل شما هنوز تأیید نشده است.";
    if (m.includes("user_already_exists")) return "با این ایمیل قبلاً حساب ساخته شده است.";
    if (m.includes("otp") || m.includes("token")) return "کد تأیید نادرست یا منقضی شده است.";
    return m || "خطای ناشناخته";
  }

  function clearSuggest() { const box = $("#search-suggest"); if (box) box.innerHTML = ""; }

  function goCatalog(patch) {
    if (patch) patch(S.catalog);
    const next = A.catalogHash(S.catalog);
    if (location.hash === next) A.refresh();
    else location.hash = next;
  }

  const applyPrice = A.utils.debounce(() => {
    const min = $("[data-filter-min]"), max = $("[data-filter-max]");
    goCatalog((f) => { f.min = min && min.value ? min.value : ""; f.max = max && max.value ? max.value : ""; f.page = 1; });
  }, 650);

  function syncCartUI() {
    A.refresh();
    if (overlay.kind === "cart") overlay.open("cart", A.ui.cartDrawer());
    if (overlay.kind === "menu") overlay.open("menu", A.ui.menuDrawer());
  }

  function openCart() { overlay.open("cart", A.ui.cartDrawer()); }
  function openMenu() { overlay.open("menu", A.ui.menuDrawer()); }

  /* ------------------------------------------------ place order (local + backend) */
  async function placeOrder(form) {
    const fd = new FormData(form);
    const address = { recipient: fd.get("recipient"), phone: fd.get("phone"), province: fd.get("province"),
      city: fd.get("city"), address: fd.get("address"), postal_code: fd.get("postal") };
    const payment = fd.get("payment"), slot = fd.get("slot"), note = fd.get("note");
    const btn = $("#place-order-btn");
    const resetBtn = () => { if (btn) { btn.disabled = false; btn.textContent = "ثبت نهایی سفارش"; } };
    if (btn) { btn.disabled = true; btn.textContent = "در حال ثبت سفارش…"; }
    try {
      if (S.backend === "online" && !A.feat.isBackendUser() && !S.demoUser) {
        resetBtn();
        toast("برای ثبت سفارش واقعی ابتدا وارد حساب شوید.", "error");
        location.hash = "#/auth"; return;
      }
      if (A.feat.isBackendUser() && S.backend === "online") {
        const result = await API.rest.rpc("place_order", {
          p_items: S.cart.map((i) => ({ product_id: i.id, variant: i.variant || "", qty: i.qty })),
          p_address: address, p_payment_method: payment, p_delivery_slot: slot,
          p_coupon_code: S.coupon || null, p_note: note || null
        });
        const order = Array.isArray(result) ? result[0] : result;
        S.orders.unshift({ id: order.order_id, tracking_code: order.tracking_code, status: order.status || "registered",
          payment_method: payment, total: Number(order.total), created_at: new Date().toISOString(),
          items: S.cart.map((i) => ({ id: i.id, qty: i.qty, unit_price: A.cart.byId(i.id)?.price || 0 })) });
        S.cart = []; S.coupon = null; A.persist();
        await A.feat.loadBackend(); await A.feat.syncUserData();
        location.hash = "#/success/" + encodeURIComponent(order.tracking_code);
      } else {
        const t = A.cart.totals();
        const code = "AS-" + new Date().toISOString().slice(2, 10).replaceAll("-", "") + "-" +
          Math.random().toString(36).slice(2, 8).toUpperCase();
        S.cart.forEach((i) => { const p = A.cart.byId(i.id); if (p) { p.stock = Math.max(0, p.stock - i.qty); p.sold += i.qty; } });
        A.utils.store.set("ashop_local_catalog", S.products);
        S.orders.unshift({ id: code, tracking_code: code, status: "registered", payment_method: payment,
          total: t.total, created_at: new Date().toISOString(), address, delivery_slot: slot,
          items: S.cart.map((i) => ({ id: i.id, qty: i.qty, unit_price: A.cart.byId(i.id)?.price || 0 })) });
        if (!S.addresses.length) S.addresses = [address];
        S.cart = []; S.coupon = null; A.persist();
        location.hash = "#/success/" + encodeURIComponent(code);
      }
    } catch (e) {
      resetBtn();
      toast("ثبت سفارش انجام نشد: " + friendlyError(e), "error");
    }
  }

  async function saveAdminProduct(form) {
    const fd = new FormData(form), oldId = form.dataset.id;
    const price = +fd.get("price"), oldPrice = +fd.get("oldPrice") || price;
    const discount = oldPrice > price ? Math.round((1 - price / oldPrice) * 100) : 0;
    const cat = S.categories.find((c) => c.id === fd.get("category")) || S.categories[0];
    const slug = (fd.get("name") || "product").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || ("product-" + Date.now());
    const base = oldId ? A.cart.byId(oldId) : null;
    const p = Object.assign({}, base || { sku: "AS-" + Date.now().toString().slice(-6), reviewsCount: 0, sold: 0,
      warranty: "گارانتی ۱۲ ماهه معتبر", seller: "A-Shop", colors: ["مشکی"], variants: ["نسخه استاندارد"],
      features: ["ضمانت اصالت کالا"], specs: {}, description: "", tags: [], amazing: discount >= 14, hue: cat.hue, visual: cat.visual, isActive: true },
      { id: oldId || slug, name: fd.get("name"), brand: fd.get("brand"),
        brandId: (fd.get("brand") || "").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        category: cat.id, categoryName: cat.name, price, oldPrice, discount, stock: +fd.get("stock"), rating: +fd.get("rating") });
    try {
      if (S.backend === "online" && !A.feat.isBackendUser() && !S.demoUser) {
        toast("برای مدیریت واقعی ابتدا وارد حساب مدیر شوید.", "error");
        location.hash = "#/auth"; return;
      }
      if (A.feat.isBackendUser() && S.backend === "online") {
        await API.rest.upsert("brands", { id: p.brandId, name: p.brand }, "id");
        await API.rest.upsert("products", { id: p.id, sku: p.sku, name: p.name, brand_id: p.brandId, category_id: p.category,
          price: p.price, old_price: p.oldPrice, discount: p.discount, rating: p.rating, reviews_count: p.reviewsCount,
          stock: p.stock, sold: p.sold, warranty: p.warranty, seller: p.seller, colors: p.colors, variants: p.variants,
          features: p.features, specs: p.specs, description: p.description, tags: p.tags, is_amazing: p.amazing,
          hue: p.hue, visual: p.visual, is_active: true }, "id");
        await A.feat.loadBackend();
      } else {
        const ix = S.products.findIndex((x) => x.id === p.id);
        if (ix >= 0) S.products[ix] = p; else S.products.unshift(p);
        A.utils.store.set("ashop_local_catalog", S.products);
      }
      overlay.close(); toast("محصول ذخیره شد.", "success"); A.refresh();
    } catch (e) { toast("ذخیره محصول انجام نشد: " + friendlyError(e), "error"); }
  }

  /* ------------------------------------------------ click registry */
  const clicks = {
    "open-cart": openCart,
    "open-menu": openMenu,
    "close-overlay": () => { overlay.close(); },
    "toggle-theme": () => { A.dom.theme.toggle(); A.refresh(); },
    "scroll-top": () => { try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (_) { try { window.scrollTo(0, 0); } catch (_) {} } },

    "add-cart": (el) => {
      if (A.cart.add(el.dataset.id)) { A.refresh(); openCart(); }
    },
    "qty": (el) => {
      A.cart.setQty(el.dataset.id, el.dataset.variant, +el.dataset.delta);
      syncCartUI();
    },
    "remove-cart": (el) => {
      A.cart.remove(el.dataset.id, el.dataset.variant);
      syncCartUI();
    },
    "save-later": (el) => {
      A.cart.saveLater(el.dataset.id, el.dataset.variant);
      syncCartUI();
    },

    "toggle-fav": async (el) => {
      const id = el.dataset.id;
      const on = S.favorites.includes(id);
      S.favorites = on ? S.favorites.filter((x) => x !== id) : [...S.favorites, id];
      A.persist();
      if (A.feat.isBackendUser()) {
        try {
          if (on) await API.rest.remove("favorites", `user_id=eq.${API.userId}&product_id=eq.${encodeURIComponent(id)}`);
          else await API.rest.upsert("favorites", { user_id: API.userId, product_id: id }, "user_id,product_id");
        } catch (_) {}
      }
      toast(on ? "از علاقه‌مندی‌ها حذف شد." : "به علاقه‌مندی‌ها اضافه شد.", "success");
      A.refresh();
    },

    "toggle-compare": (el) => {
      const id = el.dataset.id;
      if (S.compare.includes(id)) S.compare = S.compare.filter((x) => x !== id);
      else if (S.compare.length >= 3) { toast("حداکثر سه کالا قابل مقایسه است.", "error"); return; }
      else S.compare.push(id);
      A.persist(); A.refresh();
    },
    "clear-compare": () => { S.compare = []; A.persist(); A.refresh(); },
    "show-compare": () => {
      const items = S.compare.map(A.cart.byId).filter(Boolean);
      if (items.length >= 2) overlay.open("compare", A.ui.compareModal(items));
      else toast("برای مقایسه حداقل دو کالا انتخاب کنید.", "info");
    },

    "share": async (el) => {
      const url = location.href;
      try {
        if (navigator.share) await navigator.share({ title: A.cart.byId(el.dataset.id)?.name, url });
        else { await navigator.clipboard.writeText(url); toast("لینک محصول کپی شد.", "success"); }
      } catch (_) {}
    },

    "gallery": (el) => { S.galleryIndex = +el.dataset.index; A.refresh(); },
    "open-lightbox": () => {
      const p = A.cart.byId(A.router.parse().parts[1]);
      S.lightboxIndex = S.galleryIndex;
      if (p) overlay.open("lightbox", A.ui.lightbox(p, S.lightboxIndex));
    },
    "lightbox-nav": (el) => {
      const p = A.cart.byId(A.router.parse().parts[1]); if (!p) return;
      S.lightboxIndex = (S.lightboxIndex + (+el.dataset.dir) + 4) % 4;
      overlay.open("lightbox", A.ui.lightbox(p, S.lightboxIndex));
    },
    "lightbox-goto": (el) => {
      const p = A.cart.byId(A.router.parse().parts[1]); if (!p) return;
      S.lightboxIndex = +el.dataset.index;
      overlay.open("lightbox", A.ui.lightbox(p, S.lightboxIndex));
    },

    "variant": (el) => { S.selectedVariant = el.dataset.value; A.refresh(); },
    "color": (el) => { S.selectedColor = el.dataset.value; A.refresh(); },

    "hero-goto": (el) => {
      const slides = $$(".hero-slide");
      if (!slides.length) return;
      const n = slides.length;
      S.heroIndex = el.dataset.index !== undefined
        ? +el.dataset.index
        : (S.heroIndex + (+el.dataset.dir) + n) % n;
      A.ui.showSlide(S.heroIndex);
    },

    "rail-scroll": (el) => {
      const rail = document.getElementById(el.dataset.target);
      if (rail && rail.scrollBy) { try { rail.scrollBy({ left: (+el.dataset.dir) * 340, behavior: "smooth" }); } catch (_) { try { rail.scrollLeft += (+el.dataset.dir) * 340; } catch (_) {} } }
    },

    "clear-filters": () => { location.hash = "#/catalog"; },
    "remove-chip": (el) => {
      const key = el.dataset.chip;
      goCatalog((f) => {
        f.page = 1;
        if (key === "cat") f.cat = "";
        else if (key === "q") f.q = "";
        else if (key === "discount") f.discount = false;
        else if (key === "stock") f.stock = false;
        else if (key === "rating") f.rating = 0;
        else if (key === "price") { f.min = ""; f.max = ""; }
        else if (key.startsWith("brand:")) f.brands = f.brands.filter((b) => b !== key.slice(6));
      });
    },
    "toggle-filters": () => {
      const root = document.documentElement;
      if (root && root.classList) { try { root.classList.toggle("filters-open"); } catch (_) {} }
    },
    "load-more": () => goCatalog((f) => { f.page = f.page + 1; }),

    "auth-tab": (el) => {
      $$("[data-action='auth-tab']").forEach((b) => { try { b.classList.toggle("active", b === el); } catch (_) {} });
      const email = $("#auth-email"), otp = $("#auth-otp");
      if (email) email.hidden = el.dataset.tab !== "email";
      if (otp) otp.hidden = el.dataset.tab !== "otp";
    },

    "demo-login": async () => {
      try {
        await API.auth.signIn("demo@a-shop.ir", "Demo1234");
        await A.feat.loadProfileAndSync();
        toast("با حساب آزمایشی وارد شدید.", "success");
        location.hash = "#/account";
      } catch (_) {
        S.demoUser = { id: "demo-user", email: "demo@a-shop.ir", displayName: "کاربر آزمایشی", role: "customer" };
        S.user = S.demoUser; A.utils.store.set("ashop_demo_user", S.demoUser);
        toast("حساب آزمایشی محلی فعال شد.", "success");
        location.hash = "#/account";
      }
    },
    "demo-admin": () => {
      S.demoUser = { id: "demo-admin", email: "admin@a-shop.ir", displayName: "مدیر نمایشی", role: "admin" };
      S.user = S.demoUser; A.utils.store.set("ashop_demo_user", S.demoUser);
      A.refresh();
    },
    "logout": async () => {
      await API.auth.signOut();
      S.user = null; S.profile = null; S.demoUser = null; A.utils.store.set("ashop_demo_user", null);
      toast("از حساب خارج شدید.", "success");
      if (overlay.kind === "menu") overlay.close();
      location.hash = "#/";
    },

    "write-review": (el) => {
      if (!S.user) { toast("برای ثبت دیدگاه وارد شوید.", "error"); location.hash = "#/auth"; return; }
      overlay.open("review", A.ui.reviewModal(el.dataset.id));
    },

    "admin-new-product": () => overlay.open("modal", A.ui.productFormModal(null)),
    "admin-edit-product": (el) => overlay.open("modal", A.ui.productFormModal(A.cart.byId(el.dataset.id))),
    "admin-delete-product": async (el) => {
      const id = el.dataset.id;
      if (!confirm("این محصول حذف/غیرفعال شود؟")) return;
      try {
        if (A.feat.isBackendUser() && S.backend === "online") {
          await API.rest.update("products", `id=eq.${encodeURIComponent(id)}`, { is_active: false });
          await A.feat.loadBackend();
        } else {
          S.products = S.products.filter((p) => p.id !== id);
          A.utils.store.set("ashop_local_catalog", S.products);
        }
        toast("محصول حذف شد.", "success"); A.refresh();
      } catch (e) { toast(friendlyError(e), "error"); }
    },
    "reset-local-catalog": () => {
      A.utils.store.del("ashop_local_catalog");
      S.products = structuredClone(window.ASHOP_DATA.products);
      toast("کاتالوگ نمایشی بازنشانی شد.", "success"); A.refresh();
    },

    "copy-text": async (el) => {
      try { await navigator.clipboard.writeText(el.dataset.text || ""); toast("کپی شد.", "success"); }
      catch (_) { toast("کپی خودکار ممکن نشد؛ کد را دستی انتخاب کنید.", "info"); }
    }
  };

  /* ------------------------------------------------ delegated listeners */
  document.addEventListener("click", async (e) => {
    const el = e.target && e.target.closest ? e.target.closest("[data-action]") : null;
    if (!e.target || !e.target.closest || !e.target.closest(".search-wrap")) clearSuggest();
    if (!el) return;
    const fn = clicks[el.dataset.action];
    if (!fn) return;
    try { await fn(el); } catch (err) { console.warn(err); toast(friendlyError(err), "error"); }
  });

  document.addEventListener("submit", async (e) => {
    const form = e.target;
    if (!form || !form.id) return;
    e.preventDefault();
    const fd = new FormData(form);
    try {
      if (form.id === "search-form") {
        const inp = $("#search-input");
        const q = inp && inp.value ? inp.value.trim() : String(fd.get("q") || "").trim();
        S.catalog.q = q; clearSuggest();
        const next = "#/catalog?q=" + encodeURIComponent(q);
        if (location.hash === next) A.refresh();
        else location.hash = next;
      } else if (form.id === "coupon-form") {
        const code = String(fd.get("code") || "").trim().toUpperCase();
        const c = S.coupons.find((x) => x.code === code && x.isActive);
        if (!c) { toast("کد تخفیف معتبر نیست.", "error"); return; }
        if (A.cart.totals().subtotal < c.minTotal) { toast("مبلغ سبد برای این کد کافی نیست.", "error"); return; }
        S.coupon = code; A.persist(); toast("کد تخفیف اعمال شد.", "success"); A.refresh();
      } else if (form.id === "checkout-form") await placeOrder(form);
      else if (form.id === "login-form") {
        await API.auth.signIn(fd.get("email"), fd.get("password"));
        await A.feat.loadProfileAndSync();
        toast("خوش آمدید.", "success"); location.hash = "#/account";
      } else if (form.id === "signup-form") {
        const data = await API.auth.signUp(fd.get("email"), fd.get("password"), fd.get("name"));
        if (data?.access_token) { await A.feat.loadProfileAndSync(); toast("حساب شما ساخته شد.", "success"); location.hash = "#/account"; }
        else toast("حساب ساخته شد؛ لینک تأیید به ایمیل شما ارسال شد.", "success");
      } else if (form.id === "otp-send-form") {
        S.otpPhone = String(fd.get("phone")).trim();
        await API.auth.sendOtp(S.otpPhone);
        const send = $("#otp-send-form"), verify = $("#otp-verify-form");
        if (send) send.hidden = true;
        if (verify) verify.hidden = false;
        toast("کد پیامکی ارسال شد.", "success");
      } else if (form.id === "otp-verify-form") {
        await API.auth.verifyOtp(S.otpPhone, fd.get("token"));
        await A.feat.loadProfileAndSync();
        toast("خوش آمدید.", "success"); location.hash = "#/account";
      } else if (form.id === "profile-form") {
        const name = fd.get("name"), phone = fd.get("phone");
        if (A.feat.isBackendUser()) {
          const rows = await API.rest.update("profiles", `id=eq.${API.userId}`, { display_name: name, phone });
          S.profile = rows[0] || S.profile;
        } else if (S.demoUser) {
          S.demoUser.displayName = name; S.user = S.demoUser; A.utils.store.set("ashop_demo_user", S.demoUser);
        }
        toast("پروفایل ذخیره شد.", "success"); A.refresh();
      } else if (form.id === "address-form") {
        const addr = { recipient: fd.get("recipient"), phone: fd.get("phone"), province: fd.get("province"),
          city: fd.get("city"), address: fd.get("address") };
        if (A.feat.isBackendUser()) {
          const rows = await API.rest.insert("addresses", { ...addr, user_id: API.userId });
          S.addresses.unshift(rows[0]);
        } else S.addresses.unshift(addr);
        A.persist(); toast("نشانی ذخیره شد.", "success"); A.refresh();
      } else if (form.id === "review-form") {
        const review = { productId: form.dataset.id, displayName: S.profile?.display_name || S.user.displayName || "کاربر A-Shop",
          rating: +fd.get("rating"), title: fd.get("title"), body: fd.get("body"), verified: true, helpful: 0 };
        if (A.feat.isBackendUser() && S.backend === "online") {
          await API.rest.insert("reviews", { product_id: review.productId, user_id: API.userId,
            display_name: review.displayName, rating: review.rating, title: review.title, body: review.body, verified: true });
          S.remoteReviews = S.remoteReviews || {};
          S.remoteReviews[review.productId] = [review, ...(S.remoteReviews[review.productId] || [])];
        } else {
          window.ASHOP_DATA.reviews.unshift(review);
          S.remoteReviews = S.remoteReviews || {};
          S.remoteReviews[review.productId] = [review, ...A.productReviews(A.cart.byId(review.productId) || { id: review.productId })];
        }
        overlay.close(); toast("دیدگاه شما ثبت شد.", "success"); A.refresh();
      } else if (form.id === "question-form") {
        const q = fd.get("question");
        if (A.feat.isBackendUser() && S.backend === "online") {
          await API.rest.insert("questions", { product_id: form.dataset.id, user_id: API.userId,
            display_name: S.profile?.display_name || "کاربر A-Shop", question: q });
        }
        form.reset(); toast("پرسش شما ثبت شد و پس از پاسخ نمایش داده می‌شود.", "success");
      } else if (form.id === "admin-product-form") await saveAdminProduct(form);
    } catch (err) { toast(friendlyError(err), "error"); }
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    const status = t.closest("[data-action-change]");
    if (status && status.dataset.actionChange === "order-status") {
      const order = S.orders.find((o) => (o.id || o.tracking_code || o.trackingCode) === status.dataset.id);
      (async () => {
        try {
          if (A.feat.isBackendUser() && S.backend === "online" && order?.id)
            await API.rest.update("orders", `id=eq.${order.id}`, { status: t.value });
          if (order) order.status = t.value;
          A.persist(); toast("وضعیت سفارش به‌روزرسانی شد.", "success");
        } catch (err) { toast(friendlyError(err), "error"); A.refresh(); }
      })();
      return;
    }
    const cat = t.closest("[data-filter-cat]");
    if (cat) { goCatalog((f) => { f.cat = cat.dataset.filterCat; f.page = 1; }); return; }
    const brand = t.closest("[data-filter-brand]");
    if (brand) {
      const id = brand.dataset.filterBrand;
      goCatalog((f) => { f.brands = brand.checked ? [...f.brands, id] : f.brands.filter((b) => b !== id); f.page = 1; });
      return;
    }
    const tog = t.closest("[data-filter-toggle]");
    if (tog) {
      const key = tog.dataset.filterToggle;
      goCatalog((f) => {
        if (key === "rating") f.rating = tog.checked ? 4.5 : 0;
        else if (key === "stock") f.stock = tog.checked;
        else if (key === "discount") f.discount = tog.checked;
        f.page = 1;
      });
    }
  });

  document.addEventListener("input", (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("[data-filter-min],[data-filter-max]")) { applyPrice(); return; }
    if (t.id !== "search-input") return;
    const q = String(t.value || "").trim().toLowerCase();
    const box = $("#search-suggest");
    if (!box) return;
    if (q.length < 2) { box.innerHTML = ""; return; }
    const hits = S.products.filter((p) => (p.name + " " + p.brand).toLowerCase().includes(q)).slice(0, 6);
    box.innerHTML = `<div class="search-suggest">${hits.length
      ? `<div class="suggest-title">${icon("search", "icon icon-sm")} نتایج جستجو</div>` + hits.map((p) =>
        `<a class="suggest-item" href="#/product/${p.id}"><span class="suggest-thumb">${A.visuals.visual(p)}</span>
         <span class="suggest-info"><bdi>${esc(p.name)}</bdi><small>${esc(p.categoryName)}</small></span>
         <span class="suggest-price">${A.utils.money(p.price)}</span></a>`).join("")
      : '<div class="suggest-empty">نتیجه‌ای پیدا نشد</div>'}</div>`;
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlay.kind) { overlay.close(); A.refresh(); return; }
    if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === "k") {
      const inp = $("#search-input");
      if (inp && inp.focus) { e.preventDefault(); try { inp.focus(); } catch (_) {} }
      return;
    }
    if (overlay.kind === "lightbox" && A.router.parse().parts[0] === "product") {
      if (e.key === "ArrowLeft") clicks["lightbox-nav"]({ dataset: { dir: 1 } });
      else if (e.key === "ArrowRight") clicks["lightbox-nav"]({ dataset: { dir: -1 } });
    }
  });

  A.actions = { clicks, friendlyError, placeOrder };
})();
