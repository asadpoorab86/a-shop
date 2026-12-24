/* A-Shop view — account: profile, orders, favorites, addresses. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const { esc, faNum, money, dateFa } = A.utils;
  const S = A.state;
  const { visual } = A.visuals;
  const icon = A.icon;
  const ui = A.ui;

  A.ORDER_STATUS = {
    registered: ["ثبت‌شده", "amber"], confirmed: ["تأییدشده", ""], preparing: ["در حال آماده‌سازی", ""],
    shipped: ["ارسال‌شده", ""], delivered: ["تحویل‌شده", "green"], cancelled: ["لغوشده", "red"]
  };

  function accountView(_params, vars) {
    if (!S.user) { location.hash = "#/auth"; return ""; }
    const tab = vars.tab || "profile";
    const name = S.profile?.display_name || S.user.displayName || "کاربر A-Shop";
    let body = "";

    if (tab === "orders") {
      body = `<h2 class="panel-title">${icon("package")} سفارش‌های من</h2>${S.orders.length ? S.orders.map((o) => `
        <article class="order-card">
          <div class="order-head"><b dir="ltr">${esc(o.tracking_code || o.trackingCode)}</b>
            <span class="pill ${A.ORDER_STATUS[o.status]?.[1] || ""}">${A.ORDER_STATUS[o.status]?.[0] || esc(o.status)}</span>
            <span class="order-total">${money(o.total)}</span></div>
          <div class="order-meta">${dateFa(o.created_at)} ·
            ${o.payment_method === "store_contact" ? "تماس فروشگاه" : "پرداخت هنگام تحویل"}</div>
          ${(o.items || o.order_items || []).map((i) => {
            const p = A.cart.byId(i.id);
            return `<div class="checkout-item">
              ${p ? `<a class="checkout-thumb" href="#/product/${p.id}">${visual(p)}</a>` : ""}
              <span class="checkout-item-name"><bdi>${esc(i.product_name || p?.name || i.id)}</bdi><small>تعداد: ${faNum(i.qty)}</small></span>
              <span>${money((i.unit_price || p?.price || 0) * i.qty)}</span></div>`;
          }).join("")}
        </article>`).join("")
        : `<div class="empty empty-inline">${ui.emptyState({ ic: "package", title: "هنوز سفارشی ثبت نکرده‌اید", text: "اولین خریدتان را از تخفیف‌های امروز شروع کنید.", actions: `<a class="btn btn-primary" href="#/catalog">شروع خرید</a>` })}</div>`}`;
    } else if (tab === "favorites") {
      const items = S.favorites.map(A.cart.byId).filter(Boolean);
      body = `<h2 class="panel-title">${icon("heart")} علاقه‌مندی‌ها</h2>${items.length
        ? `<div class="product-grid product-grid-account">${items.map((p) => ui.productCard(p)).join("")}</div>`
        : `<div class="empty empty-inline">${ui.emptyState({ ic: "heart", title: "لیست علاقه‌مندی‌ها خالی است", text: "با دکمه قلب روی هر کالا، آن را اینجا نگه دارید.", actions: `<a class="btn btn-primary" href="#/catalog">مشاهده کالاها</a>` })}</div>`}`;
    } else if (tab === "addresses") {
      body = `<h2 class="panel-title">${icon("pin")} نشانی‌ها</h2>
        ${S.addresses.map((a) => `<article class="order-card address-card">
          <span class="address-icon">${icon("pin")}</span><span><b>${esc(a.recipient)}</b>
          <span class="address-line">${esc(a.province || "")}، ${esc(a.city)}، ${esc(a.address)}</span>
          <small>${esc(a.phone)} ${a.postal_code || a.postal ? "· کد پستی " + esc(a.postal_code || a.postal) : ""}</small></span></article>`).join("")
        || '<p class="form-hint">نشانی ذخیره‌شده‌ای ندارید؛ هنگام ثبت سفارش نشانی ذخیره می‌شود.</p>'}
        <h3 class="panel-subtitle">${icon("plus")} افزودن نشانی جدید</h3>
        <form id="address-form" class="form-grid">
          <label class="field"><span>گیرنده</span><input class="input" name="recipient" required></label>
          <label class="field"><span>موبایل</span><input class="input" name="phone" required></label>
          <label class="field"><span>استان</span><input class="input" name="province"></label>
          <label class="field"><span>شهر</span><input class="input" name="city" required></label>
          <label class="field full"><span>نشانی</span><input class="input" name="address" required></label>
          <button class="btn btn-primary">افزودن نشانی</button></form>`;
    } else {
      body = `<h2 class="panel-title">${icon("user")} پروفایل من</h2>
        <form id="profile-form" class="form-grid">
          <label class="field"><span>نام نمایشی</span><input class="input" name="name" value="${esc(name)}"></label>
          <label class="field"><span>ایمیل</span><input class="input" value="${esc(S.profile?.email || S.user.email || "")}" disabled dir="ltr"></label>
          <label class="field"><span>موبایل</span><input class="input" name="phone" value="${esc(S.profile?.phone || S.user.phone || "")}"></label>
          <label class="field"><span>نوع حساب</span><input class="input" value="${A.feat.isAdmin() ? "مدیر فروشگاه" : "مشتری"}" disabled></label>
          <button class="btn btn-primary">ذخیره تغییرات</button></form>
        <div class="admin-stats account-stats">
          <a class="stat" href="#/account/orders"><span class="stat-icon">${icon("package")}</span><b>${faNum(S.orders.length)}</b><span>سفارش</span></a>
          <a class="stat" href="#/account/favorites"><span class="stat-icon">${icon("heart")}</span><b>${faNum(S.favorites.length)}</b><span>علاقه‌مندی</span></a>
          <a class="stat" href="#/cart"><span class="stat-icon">${icon("cart")}</span><b>${faNum(A.cart.count())}</b><span>کالا در سبد</span></a></div>`;
    }

    return ui.page(`
      ${ui.breadcrumbs([{ label: "A-Shop", href: "#/" }, { label: "حساب کاربری" }])}
      <div class="account-layout">
        <aside class="panel side-menu">
          <div class="account-who"><span class="avatar avatar-lg">${esc(String(name).trim().charAt(0) || "ک")}</span>
            <span><b>${esc(name)}</b><small dir="ltr">${esc(S.user.email || S.user.phone || "")}</small></span></div>
          <a class="${tab === "profile" ? "active" : ""}" href="#/account">${icon("user")} پروفایل</a>
          <a class="${tab === "orders" ? "active" : ""}" href="#/account/orders">${icon("package")} سفارش‌ها</a>
          <a class="${tab === "favorites" ? "active" : ""}" href="#/account/favorites">${icon("heart")} علاقه‌مندی‌ها</a>
          <a class="${tab === "addresses" ? "active" : ""}" href="#/account/addresses">${icon("pin")} نشانی‌ها</a>
          ${A.feat.isAdmin() ? `<a href="#/admin">${icon("sliders")} پنل مدیریت</a>` : ""}
          <button data-action="logout">${icon("logout")} خروج از حساب</button>
        </aside>
        <section class="panel account-panel">${body}</section>
      </div>`);
  }

  A.views.account = accountView;
})();
