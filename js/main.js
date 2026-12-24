/* A-Shop main — bootstraps routes, render loop, mount hooks and global timers. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const { $, $$ } = A.dom;
  const S = A.state;
  const router = A.router;
  const TITLES = {
    home: "A-Shop | فروشگاه اینترنتی کالای دیجیتال",
    catalog: () => {
      const f = S.catalog;
      const cat = S.categories.find((c) => c.id === f.cat)?.name;
      return (cat || (f.q ? `جستجوی «${f.q}»` : "همه کالاها")) + " | A-Shop";
    },
    product: (v) => (A.cart.byId(v.id)?.name || "محصول") + " | A-Shop",
    cart: "سبد خرید | A-Shop",
    checkout: "ثبت سفارش | A-Shop",
    success: "سفارش ثبت شد | A-Shop",
    auth: "ورود | ثبت‌نام | A-Shop",
    account: "حساب کاربری | A-Shop",
    admin: "پنل مدیریت | A-Shop",
    guide: "راهنمای خرید | A-Shop"
  };

  router
    .add("/", "home", A.views.home, TITLES.home)
    .add("/catalog", "catalog", A.views.catalog, TITLES.catalog)
    .add("/product/:id", "product", A.views.product, TITLES.product)
    .add("/cart", "cart", A.views.cart, TITLES.cart)
    .add("/checkout", "checkout", A.views.checkout, TITLES.checkout)
    .add("/success/:code", "success", A.views.success, TITLES.success)
    .add("/auth", "auth", A.views.auth, TITLES.auth)
    .add("/account", "account", A.views.account, TITLES.account)
    .add("/account/:tab", "account", A.views.account, TITLES.account)
    .add("/admin", "admin", A.views.admin, TITLES.admin)
    .add("/guide", "guide", A.views.guide, TITLES.guide);

  /* ------------------------------------------------ render loop */
  function render(scroll = true) {
    A.mount.cleanup();
    const root = document.documentElement;
    if (root && root.classList) { try { root.classList.remove("filters-open"); } catch (_) {} }
    const match = router.resolve();
    router.current = match;
    const name = match ? match.name : "notfound";
    const viewFn = match ? match.handler : A.views.notfound;
    const apply = () => {
      const app = $("#app");
      if (!app) return;
      app.innerHTML = viewFn(match && match.params ? match.params : new URLSearchParams(), match && match.vars ? match.vars : {});
      try { document.title = router.titleFor(match); } catch (_) {}
      if (scroll) {
        try { window.scrollTo({ top: 0, behavior: "instant" }); }
        catch (_) { try { window.scrollTo(0, 0); } catch (__) {} }
      }
      A.mount.after(name);
    };
    if (typeof document.startViewTransition === "function" && !A.utils.prefersReducedMotion()) {
      try { document.startViewTransition(apply); return; } catch (_) { /* fall through */ }
    }
    apply();
  }
  A.render = render;
  A.refresh = () => render(false);

  /* ------------------------------------------------ header scroll state + to-top */
  function headerScroll() {
    const y = typeof window.scrollY === "number" ? window.scrollY : 0;
    const hdr = $("#site-header");
    if (hdr && hdr.classList) { try { hdr.classList.toggle("is-scrolled", y > 10); } catch (_) {} }
    const fab = $(".to-top");
    if (fab && fab.classList) { try { fab.classList.toggle("show", y > 640); } catch (_) {} }
  }

  /* ------------------------------------------------ mount hooks (per route) */
  A.mount = {
    timers: [],
    cleanup() { for (const t of this.timers) { try { clearInterval(t); } catch (_) {} } this.timers = []; },
    every(ms, fn) { const id = setInterval(fn, ms); this.timers.push(id); return id; },
    after(name) {
      A.dom.reveal();
      headerScroll();
      if (name === "home") { mountHero(); countUp(); }
    }
  };

  function mountHero() {
    const slider = $("#hero-slider");
    if (!slider) return;
    let paused = false;
    const n = () => ($$(".hero-slide").length || 3);
    A.mount.every(6000, () => {
      if (paused || document.hidden) return;
      A.ui.showSlide((S.heroIndex + 1) % n());
    });
    if (slider.addEventListener) {
      slider.addEventListener("mouseenter", () => { paused = true; });
      slider.addEventListener("mouseleave", () => { paused = false; });
      let x0 = null;
      slider.addEventListener("touchstart", (e) => {
        x0 = e.touches && e.touches[0] ? e.touches[0].clientX : null;
      }, { passive: true });
      slider.addEventListener("touchend", (e) => {
        if (x0 === null) return;
        const x1 = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : null;
        if (x1 === null) { x0 = null; return; }
        const d = x1 - x0;
        if (Math.abs(d) > 42) A.ui.showSlide((S.heroIndex + (d > 0 ? -1 : 1) + n()) % n());
        x0 = null;
      }, { passive: true });
    }
  }

  function countUp() {
    const nums = $$(".stat-num[data-count]");
    if (!nums.length) return;
    const fill = (el) => { el.textContent = A.utils.faNum(+el.dataset.count || 0) + (el.dataset.suffix || ""); };
    if (typeof IntersectionObserver !== "function" || A.utils.prefersReducedMotion()) { nums.forEach(fill); return; }
    const io2 = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        const el = en.target;
        io2.unobserve(el);
        const target = +el.dataset.count || 0, suffix = el.dataset.suffix || "";
        const steps = 26; let i = 0;
        const iv = setInterval(() => {
          i++;
          el.textContent = A.utils.faNum(Math.round(target * i / steps)) + suffix;
          if (i >= steps) { clearInterval(iv); fill(el); }
        }, 28);
      }
    }, { threshold: 0.35 });
    nums.forEach((el) => io2.observe(el));
  }

  /* ------------------------------------------------ global timers */
  function tickCountdown() {
    const el = $("#countdown");
    if (!el) return;
    const now = new Date(), end = new Date(now);
    end.setHours(23, 59, 59, 999);
    const s = Math.max(0, Math.floor((end - now) / 1000));
    const h = String(Math.floor(s / 3600)).padStart(2, "0"),
      m = String(Math.floor(s % 3600 / 60)).padStart(2, "0"),
      ss = String(s % 60).padStart(2, "0");
    el.innerHTML = `<span>${A.utils.faNum(h)}</span>:<span>${A.utils.faNum(m)}</span>:<span>${A.utils.faNum(ss)}</span>`;
  }
  setInterval(tickCountdown, 1000);

  setInterval(() => {
    const msgs = $$(".announce-msg");
    if (msgs.length < 2) return;
    let cur = 0;
    msgs.forEach((m, i) => { if (m.classList && m.classList.contains("show")) cur = i; });
    const next = (cur + 1) % msgs.length;
    msgs.forEach((m, i) => { try { m.classList.toggle("show", i === next); } catch (_) {} });
  }, 5200);

  /* ------------------------------------------------ global listeners */
  window.addEventListener("hashchange", () => { A.dom.overlay.close(); render(true); });
  window.addEventListener("scroll", headerScroll, { passive: true });

  /* ------------------------------------------------ boot */
  (async function boot() {
    A.dom.enableFx();
    A.dom.theme.init();
    render(true);
    await A.feat.loadBackend();
    await A.feat.loadProfileAndSync();
    render(false);
  })();
})();
