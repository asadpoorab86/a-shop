/* A-Shop core — DOM layer: selectors, toasts, overlays, theme, scroll reveal.
   Every browser API used here is feature-detected so the headless smoke
   test (minimal DOM shim) keeps working. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const { store, esc } = A.utils;

  const $ = (s, r) => { try { return (r || document).querySelector(s); } catch (_) { return null; } };
  const $$ = (s, r) => { try { return [...(r || document).querySelectorAll(s)]; } catch (_) { return []; } };

  /* ------------------------------------------------ toasts (optional undo action) */
  function toast(msg, type = "info", opts = {}) {
    const root = $("#toast-root"); if (!root || !root.appendChild) return;
    const el = document.createElement("div");
    el.className = "toast toast-" + type;
    const ic = type === "success" ? "check" : type === "error" ? "alert" : "info";
    el.innerHTML =
      `<span class="toast-ic">${A.icon(ic, "icon icon-sm")}</span>` +
      `<span class="toast-msg">${esc(msg)}</span>` +
      (opts.actionLabel ? `<button class="toast-act" type="button">${esc(opts.actionLabel)}</button>` : "");
    root.appendChild(el);
    let done = false;
    const dismiss = () => {
      if (done) return; done = true;
      try { el.classList.add("toast-out"); } catch (_) {}
      setTimeout(() => { try { el.remove(); } catch (_) {} }, 240);
    };
    const btn = el.querySelector ? el.querySelector(".toast-act") : null;
    if (btn) btn.addEventListener("click", () => { try { opts.onAction && opts.onAction(); } catch (_) {} dismiss(); });
    setTimeout(dismiss, opts.timeout || 3600);
  }

  /* ------------------------------------------------ overlay root (drawer/modal/lightbox) */
  const overlay = {
    kind: null, lastFocus: null,
    open(kind, html) {
      const root = $("#overlay-root"); if (!root) return;
      if (document.activeElement && document.activeElement !== document) overlay.lastFocus = document.activeElement;
      overlay.kind = kind;
      root.innerHTML = `<div class="ovl" data-ovl="${esc(kind)}">${html}</div>`;
    },
    close() {
      const root = $("#overlay-root"); if (root) root.innerHTML = "";
      overlay.kind = null;
      const lf = overlay.lastFocus;
      if (lf && lf.focus) { try { lf.focus(); } catch (_) {} }
      overlay.lastFocus = null;
    },
    isOpen(kind) { return overlay.kind === kind; }
  };

  /* ------------------------------------------------ theme manager (auto | light | dark) */
  const theme = {
    mode: "auto",
    init() { theme.mode = store.get("ashop_theme", "auto"); theme.apply(false); theme.watchSystem(); },
    system() { const m = A.utils.media("(prefers-color-scheme: dark)"); return m && m.matches ? "dark" : "light"; },
    effective() { return theme.mode === "auto" ? theme.system() : theme.mode; },
    apply(withAnim) {
      const root = document.documentElement; if (!root) return;
      if (withAnim && root.classList) {
        try { root.classList.add("theming"); setTimeout(() => { try { root.classList.remove("theming"); } catch (_) {} }, 340); } catch (_) {}
      }
      try { root.dataset.theme = theme.effective(); } catch (_) {}
    },
    toggle() {
      theme.mode = theme.effective() === "dark" ? "light" : "dark";
      store.set("ashop_theme", theme.mode);
      theme.apply(true);
    },
    watchSystem() {
      const m = A.utils.media("(prefers-color-scheme: dark)");
      if (m && typeof m.addEventListener === "function") {
        m.addEventListener("change", () => { if (theme.mode === "auto") theme.apply(true); });
      }
    }
  };

  /* ------------------------------------------------ scroll reveal (progressive enhancement) */
  let io = null;
  function enableFx() {
    const root = document.documentElement;
    if (root && root.classList && typeof IntersectionObserver === "function" && !A.utils.prefersReducedMotion()) {
      try { root.classList.add("fx"); } catch (_) {}
    }
  }
  function reveal() {
    const els = $$("[data-reveal]");
    if (!els.length) return;
    if (typeof IntersectionObserver !== "function" || A.utils.prefersReducedMotion()) {
      els.forEach((el) => { try { el.classList.add("in-view"); } catch (_) {} });
      return;
    }
    if (!io) {
      io = new IntersectionObserver((entries) => {
        for (const en of entries) {
          if (en.isIntersecting) { try { en.target.classList.add("in-view"); } catch (_) {} io.unobserve(en.target); }
        }
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    }
    els.forEach((el) => {
      if (el.dataset.delay) { try { el.style.transitionDelay = (+el.dataset.delay * 55) + "ms"; } catch (_) {} }
      io.observe(el);
    });
  }

  A.dom = { $, $$, toast, overlay, theme, reveal, enableFx };
})();
