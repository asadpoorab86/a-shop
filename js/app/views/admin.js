/* A-Shop view — admin: gate, stats, product table, order status, coupons. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const { esc, faNum, money } = A.utils;
  const S = A.state;
  const { visual } = A.visuals;
  const icon = A.icon;
  const ui = A.ui;

  function adminView() {
    if (!A.feat.isAdmin()) {
      return ui.page(`<section class="panel auth-wrap admin-gate">
        <span class="empty-icon">${icon("shield")}</span>
        <h1>پنل مدیریت A-Shop</h1>
        <p>در حالت بک‌اند، فقط کاربری که در جدول profiles نقش admin دارد وارد می‌شود.
        برای نمایش کلاسی، حالت مدیریت محلی هم در دسترس است و داده‌هایش فقط در همین مرورگر ذخیره می‌شود.</p>
        <button class="btn btn-primary btn-block" data-action="demo-admin">ورود مدیر نمایشی محلی</button>
        <a class="btn btn-block" href="#/auth">ورود با حساب مدیر واقعی</a></section>`);
    }

    const revenue = S.orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + Number(o.total || 0), 0);
    const low = S.products.filter((p) => p.stock <= 5).length;
    const stats = [
      ["package", faNum(S.products.length), "محصول"],
      ["cart", faNum(S.orders.length), "سفارش"],
      ["chart", money(revenue), "فروش ثبت‌شده"],
      ["tag", faNum(low), "کم‌موجود یا ناموجود"]
    ];

    return ui.page(`
      ${ui.breadcrumbs([{ label: "A-Shop", href: "#/" }, { label: "پنل مدیریت" },
        { label: S.backend === "online" ? "بک‌اند متصل" : "حالت نمایشی محلی" }])}
      <h1 class="page-title">پنل مدیریت</h1>
      <div class="admin-stats">${stats.map((s) => `
        <div class="stat"><span class="stat-icon">${icon(s[0])}</span><b>${s[1]}</b><span>${s[2]}</span></div>`).join("")}</div>

      <section class="panel content-panel">
        <div class="section-head"><div class="section-titles"><h2>مدیریت محصولات</h2><p>${faNum(S.products.length)} کالا در کاتالوگ</p></div>
          <button class="btn btn-primary btn-sm btn-head-action" data-action="admin-new-product">${icon("plus", "icon icon-sm")} افزودن محصول</button></div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>محصول</th><th>دسته</th><th>قیمت</th><th>موجودی</th><th>فروش</th><th>عملیات</th></tr></thead>
          <tbody>${S.products.map((p) => `<tr>
            <td><span class="table-product"><span class="table-thumb">${visual(p)}</span>
              <span><b><bdi>${esc(p.name)}</bdi></b><small><bdi>${esc(p.sku)}</bdi></small></span></span></td>
            <td>${esc(p.categoryName)}</td><td class="table-price">${money(p.price)}</td>
            <td><span class="pill ${p.stock === 0 ? "red" : p.stock <= 5 ? "amber" : "green"}">${faNum(p.stock)}</span></td>
            <td>${faNum(p.sold)}</td>
            <td><span class="table-actions">
              <button class="btn btn-sm" data-action="admin-edit-product" data-id="${p.id}">ویرایش</button>
              <button class="btn btn-sm btn-danger-ghost" data-action="admin-delete-product" data-id="${p.id}">حذف</button></span></td></tr>`).join("")}</tbody>
        </table></div>
      </section>

      <section class="panel content-panel">
        <div class="section-head"><div class="section-titles"><h2>مدیریت سفارش‌ها</h2><p>وضعیت هر سفارش را از همین‌جا تغییر دهید</p></div></div>
        ${S.orders.length ? `<div class="table-wrap"><table class="data-table">
          <thead><tr><th>کد پیگیری</th><th>مبلغ</th><th>پرداخت</th><th>وضعیت</th></tr></thead>
          <tbody>${S.orders.map((o) => `<tr><td dir="ltr"><b>${esc(o.tracking_code || o.trackingCode)}</b></td><td class="table-price">${money(o.total)}</td>
            <td>${o.payment_method === "store_contact" ? "تماس فروشگاه" : "هنگام تحویل"}</td>
            <td><select class="input input-status" data-action-change="order-status" data-id="${esc(o.id || o.tracking_code || o.trackingCode)}" aria-label="وضعیت سفارش">
            ${Object.entries(A.ORDER_STATUS).map(([k, v]) => `<option value="${k}" ${o.status === k ? "selected" : ""}>${v[0]}</option>`).join("")}</select></td></tr>`).join("")}</tbody>
        </table></div>`
        : `<div class="empty empty-inline">${ui.emptyState({ ic: "package", title: "هنوز سفارشی ثبت نشده است", text: "سفارش‌های جدید اینجا نمایش داده می‌شوند." })}</div>`}
      </section>

      <section class="panel content-panel">
        <div class="section-head"><div class="section-titles"><h2>کدهای تخفیف</h2><p>کدهای فعال فروشگاه</p></div></div>
        <div class="chip-row">${S.coupons.map((c) => `
          <span class="chip chip-coupon" dir="ltr">${icon("tag", "icon icon-sm")} ${esc(c.code)} · ${faNum(c.percent)}%</span>`).join("")}</div>
        <p class="form-hint">در حالت بک‌اند، کدها از جدول coupons خوانده می‌شوند و مدیر می‌تواند در پنل آریانت آن‌ها را تغییر دهد.</p>
        <button class="btn" data-action="reset-local-catalog">${icon("refresh", "icon icon-sm")} بازنشانی کاتالوگ نمایشی محلی</button>
      </section>`);
  }

  A.views.admin = adminView;
})();
