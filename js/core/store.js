/* A-Shop core — central state + tiny event bus.
   Single source of truth for catalog, session and UI state.
   localStorage keys are identical to v1 so existing carts/favorites survive. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const { store } = A.utils;
  const DATA = window.ASHOP_DATA;
  if (!DATA) { console.warn("A-Shop: data.js missing"); }

  A.views = A.views || {};

  const state = {
    products: store.get("ashop_local_catalog", null) || structuredClone(DATA.products),
    categories: DATA.categories,
    brands: DATA.brands,
    coupons: DATA.coupons,

    backend: "checking", /* checking | online | fallback */
    user: null, profile: null,
    demoUser: store.get("ashop_demo_user", null),

    cart: store.get("ashop_cart", []),
    favorites: store.get("ashop_favorites", []),
    compare: store.get("ashop_compare", []),
    orders: store.get("ashop_orders", []),
    addresses: store.get("ashop_addresses", []),
    coupon: store.get("ashop_coupon", null),

    heroIndex: 0, galleryIndex: 0, lightboxIndex: 0,
    selectedVariant: "", selectedColor: "",
    remoteReviews: null, otpPhone: "",
    catalog: { q: "", cat: "", brands: [], min: "", max: "", stock: false, discount: false, rating: 0, sort: "popular", page: 1 }
  };
  if (state.demoUser) state.user = state.demoUser;

  /* minimal pub/sub — features can react to state events without coupling */
  const listeners = new Set();
  A.on = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
  A.emit = (evt, detail) => { for (const fn of listeners) { try { fn(evt, detail); } catch (e) { console.warn(e); } } };

  A.persist = () => {
    store.set("ashop_cart", state.cart);
    store.set("ashop_favorites", state.favorites);
    store.set("ashop_compare", state.compare);
    store.set("ashop_orders", state.orders);
    store.set("ashop_addresses", state.addresses);
    store.set("ashop_coupon", state.coupon);
  };

  A.state = state;
})();
