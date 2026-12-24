/* A-Shop features — cart & compare state, totals, mutations with undo.
   Mutations persist locally and sync to the backend when signed in. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const S = A.state;
  const CFG = window.ASHOP_CONFIG || {};
  const { toast, $ } = A.dom;
  const { esc, faNum, money } = A.utils;

  const byId = (id) => S.products.find((p) => p.id === id);
  const count = () => S.cart.reduce((s, i) => s + i.qty, 0);
  const findItem = (id, variant) => S.cart.find((i) => i.id === id && i.variant === variant);
  const maxQty = (p) => Math.min(10, p ? p.stock : 10);

  function totals() {
    const subtotal = S.cart.reduce((s, i) => { const p = byId(i.id); return s + (p ? p.price * i.qty : 0); }, 0);
    let discount = 0;
    if (S.coupon) {
      const c = S.coupons.find((x) => x.code === S.coupon && x.isActive);
      if (c && subtotal >= c.minTotal) discount = Math.min(Math.floor(subtotal * c.percent / 100), c.maxDiscount || Infinity);
    }
    const FREE = CFG.freeShippingThreshold || 2000000;
    const shipping = subtotal === 0 || subtotal - discount >= FREE ? 0 : (CFG.shippingCost || 79000);
    return { subtotal, discount, shipping, total: subtotal - discount + shipping };
  }

  function add(id, opts = {}) {
    const p = byId(id);
    if (!p || p.stock === 0) return false;
    const onProduct = (location.hash || "").startsWith("#/product/");
    const variant = onProduct ? (S.selectedVariant || p.variants[0] || "") : (p.variants[0] || "");
    let item = findItem(id, variant);
    if (!item) { item = { id, variant, qty: 0 }; S.cart.push(item); }
    if (item.qty >= maxQty(p)) { toast("حداکثر تعداد قابل سفارش همین است.", "error"); return false; }
    item.qty++;
    A.persist(); A.feat.syncCartItem(item);
    if (!opts.silent) toast("به سبد خرید اضافه شد.", "success");
    return true;
  }

  function setQty(id, variant, delta) {
    const item = findItem(id, variant);
    if (!item) return;
    const p = byId(id);
    item.qty = Math.max(0, Math.min(maxQty(p), item.qty + delta));
    if (item.qty === 0) S.cart = S.cart.filter((i) => i !== item);
    A.persist(); A.feat.syncCartItem(item);
  }

  function remove(id, variant) {
    const ix = S.cart.findIndex((i) => i.id === id && i.variant === variant);
    if (ix < 0) return;
    const [item] = S.cart.splice(ix, 1);
    A.persist(); A.feat.syncCartItem({ ...item, qty: 0 });
    toast("کالا از سبد حذف شد.", "info", {
      actionLabel: "بازگرداندن",
      onAction: () => { S.cart.splice(ix, 0, item); A.persist(); A.feat.syncCartItem(item); A.refresh(); }
    });
  }

  function saveLater(id, variant) {
    if (!S.favorites.includes(id)) S.favorites.push(id);
    const item = findItem(id, variant);
    S.cart = S.cart.filter((i) => i !== item);
    A.persist();
    if (item) A.feat.syncCartItem({ ...item, qty: 0 });
    toast("به علاقه‌مندی‌ها منتقل شد.", "success");
  }

  /* floating compare bar */
  function compareBar() {
    if (!S.compare.length) return "";
    return `<div class="compare-bar"><span>${A.icon("scale", "icon icon-sm")} ${faNum(S.compare.length)} کالا برای مقایسه</span>
      <button class="btn btn-primary btn-sm" data-action="show-compare">مقایسه</button>
      <button class="btn btn-sm btn-compare-clear" data-action="clear-compare">پاک‌کردن</button></div>`;
  }

  A.cart = { byId, count, findItem, totals, maxQty, add, setQty, remove, saveLater, compareBar };
})();
