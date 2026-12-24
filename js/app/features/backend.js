/* A-Shop features — backend sync (Arianet BaaS).
   Talks only through window.AShopAPI (js/api.js, untouched). Logic mirrors v1. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const S = A.state;
  const API = window.AShopAPI;
  const { toast } = A.dom;

  const isAdmin = () =>
    Boolean(S.profile && S.profile.role === "admin") ||
    Boolean(S.demoUser && S.demoUser.role === "admin");

  const isBackendUser = () =>
    Boolean(API.session && API.userId && !(S.demoUser && S.user === S.demoUser));

  function mapRemoteProduct(r) {
    const cat = S.categories.find((c) => c.id === r.category_id) || {};
    return {
      id: r.id, sku: r.sku || "", name: r.name, brand: r.brands?.name || r.brand_id || "", brandId: r.brand_id || "",
      category: r.category_id, categoryName: r.categories?.name || cat.name || "", price: Number(r.price),
      oldPrice: Number(r.old_price || r.price), discount: r.discount || 0, rating: Number(r.rating || 0),
      reviewsCount: r.reviews_count || 0, stock: r.stock || 0, sold: r.sold || 0, warranty: r.warranty || "",
      seller: r.seller || "A-Shop", colors: r.colors || [], variants: r.variants || [], features: r.features || [],
      specs: r.specs || {}, description: r.description || "", tags: r.tags || [], amazing: Boolean(r.is_amazing),
      hue: r.hue ?? 356, visual: r.visual || cat.visual || "accessory", isActive: r.is_active !== false
    };
  }

  async function loadBackend() {
    if (!API.configured()) { S.backend = "fallback"; return; }
    try {
      const [products, coupons] = await Promise.all([
        API.rest.select("products", "select=*,brands(name),categories(name)&is_active=eq.true&order=sold.desc&limit=500"),
        API.rest.select("coupons", "select=*&is_active=eq.true").catch(() => null)
      ]);
      if (Array.isArray(products) && products.length) {
        S.products = products.map(mapRemoteProduct);
        S.backend = "online";
        if (Array.isArray(coupons) && coupons.length)
          S.coupons = coupons.map((c) => ({
            code: c.code, title: c.title, percent: c.percent,
            maxDiscount: Number(c.max_discount), minTotal: Number(c.min_total), isActive: c.is_active
          }));
      } else S.backend = "fallback";
    } catch (_) { S.backend = "fallback"; }
  }

  async function loadProfileAndSync() {
    if (!API.session) return;
    try {
      await API.ensureFreshSession();
      if (!API.session) return;
      const u = await API.auth.user();
      S.user = { id: u.id, email: u.email, phone: u.phone, displayName: u.user_metadata?.display_name || "" };
      S.demoUser = null; A.utils.store.set("ashop_demo_user", null);
      let rows = await API.rest.select("profiles", `select=*&id=eq.${u.id}`);
      if (!rows.length) {
        rows = await API.rest.insert("profiles", { id: u.id, display_name: S.user.displayName, email: u.email || null, phone: u.phone || null });
      }
      S.profile = rows[0] || null;
      await syncUserData();
      if (S.profile && S.profile.role === "admin") {
        try {
          const all = await API.rest.select("orders", "select=*,order_items(*)&order=created_at.desc&limit=200");
          if (Array.isArray(all)) { S.orders = all; A.persist(); }
        } catch (_) {}
      }
    } catch (e) { console.warn("profile sync", e); }
  }

  async function syncUserData() {
    if (!isBackendUser()) return;
    const uid = API.userId;
    try {
      if (S.cart.length)
        await API.rest.upsert("cart_items", S.cart.map((i) => ({ user_id: uid, product_id: i.id, variant: i.variant || "", qty: i.qty })), "user_id,product_id,variant");
      if (S.favorites.length)
        await API.rest.upsert("favorites", S.favorites.map((id) => ({ user_id: uid, product_id: id })), "user_id,product_id");
      const [cart, favs, orders, addresses] = await Promise.all([
        API.rest.select("cart_items", `select=*&user_id=eq.${uid}`),
        API.rest.select("favorites", `select=*&user_id=eq.${uid}`),
        API.rest.select("orders", `select=*,order_items(*)&user_id=eq.${uid}&order=created_at.desc`),
        API.rest.select("addresses", `select=*&user_id=eq.${uid}&order=created_at.desc`)
      ]);
      S.cart = cart.map((i) => ({ id: i.product_id, variant: i.variant, qty: i.qty }));
      S.favorites = favs.map((i) => i.product_id);
      if (orders.length || S.backend === "online") S.orders = orders;
      if (addresses.length) S.addresses = addresses;
      A.persist();
    } catch (e) { console.warn("user sync", e); }
  }

  async function syncCartItem(item) {
    if (!isBackendUser()) return;
    try {
      if (item.qty <= 0) await API.rest.remove("cart_items",
        `user_id=eq.${API.userId}&product_id=eq.${encodeURIComponent(item.id)}&variant=eq.${encodeURIComponent(item.variant || "")}`);
      else await API.rest.upsert("cart_items",
        { user_id: API.userId, product_id: item.id, variant: item.variant || "", qty: item.qty }, "user_id,product_id,variant");
    } catch (_) { toast("سبد در همین دستگاه ذخیره شد؛ همگام‌سازی سرور انجام نشد.", "error"); }
  }

  async function loadRemoteReviews(productId) {
    if (S.backend !== "online") return;
    try {
      const rows = await API.rest.select("reviews",
        `select=*&product_id=eq.${encodeURIComponent(productId)}&order=created_at.desc&limit=50`);
      S.remoteReviews = S.remoteReviews || {};
      S.remoteReviews[productId] = rows;
      if ((location.hash || "").startsWith("#/product/")) A.refresh();
    } catch (_) {}
  }

  A.feat = { isAdmin, isBackendUser, loadBackend, loadProfileAndSync, syncUserData, syncCartItem, loadRemoteReviews };
})();
