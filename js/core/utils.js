/* A-Shop core — shared utilities (formatting, storage, timing).
   Layer 1 of the frontend kernel. No DOM assumptions here. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));

  const faNum = (n) => Number(n || 0).toLocaleString("fa-IR", { maximumFractionDigits: 1 });
  const money = (n) => faNum(Math.round(Number(n) || 0)) + " تومان";
  const percent = (n) => "\u066A" + faNum(n); /* ٪ */
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  function dateFa(iso) {
    try { return iso ? new Date(iso).toLocaleDateString("fa-IR") : ""; } catch (_) { return ""; }
  }
  function timeAgo(iso) {
    try {
      const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
      if (s < 60) return "چند لحظه پیش";
      if (s < 3600) return faNum(Math.floor(s / 60)) + " دقیقه پیش";
      if (s < 86400) return faNum(Math.floor(s / 3600)) + " ساعت پیش";
      return faNum(Math.floor(s / 86400)) + " روز پیش";
    } catch (_) { return ""; }
  }

  function debounce(fn, ms = 300) {
    let t = 0;
    return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), ms); };
  }

  /* Safe localStorage wrapper — same keys as v1 so existing carts survive. */
  const store = {
    get(k, d) {
      try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? d : v; }
      catch (_) { return d; }
    },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* quota/private mode */ } },
    del(k) { try { localStorage.removeItem(k); } catch (_) {} }
  };

  const media = (q) => (typeof window.matchMedia === "function" ? window.matchMedia(q) : null);
  const prefersReducedMotion = () => { const m = media("(prefers-reduced-motion: reduce)"); return Boolean(m && m.matches); };

  A.utils = {
    esc, faNum, money, percent, clamp, dateFa, timeAgo, debounce, store, media,
    prefersReducedMotion,
    faDigits: (s) => String(s ?? "").replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d])
  };
})();
