/* A-Shop view — cart: items with steppers, coupon, free-shipping progress. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const { esc, faNum, money, percent } = A.utils;
  const S = A.state;
  const { visual } = A.visuals;
  const icon = A.icon;
  const ui = A.ui;

  function cartView() {
    if (!S.cart.length) {
      return ui.page(`<div class="panel empty-page">${ui.emptyState({
        ic: "cart", title: "سبد خرید شما خالی است",
        text: "از پیشنهادهای شگفت‌انگیز A-Shop شروع کنید.",
        actions: `<a class="btn btn-primary" href="#/catalog?discount=1">مشاهده تخفیف‌ها</a>`
      })}</div>`);
    }

    const items = S.cart.map((i) => {
      const p = A.cart.byId(i.id); if (!p) return "";
      return `<article class="cart-item">
        <a class="cart-thumb" href="#/product/${p.id}">${visual(p)}</a>
        <div class="cart-info">
          <a class="cart-name" href="#/product/${p.id}"><bdi>${esc(p.name)}</bdi></a>
          <div class="cart-sub"><bdi>${esc(i.variant || p.variants[0] || "")}</bdi> · ${esc(p.warranty)}</div>
          <div class="${p.stock > 0 ? "stock-ok" : "stock-out"}">${p.stock > 0 ? "موجود در انبار" : "ناموجود"}</div>
          <div class="cart-controls">
            <span class="qty">
              <button data-action="qty" data-id="${p.id}" data-variant="${esc(i.variant)}" data-delta="1" aria-label="افزایش تعداد">${icon("plus", "icon icon-sm")}</button>
              <span>${faNum(i.qty)}</span>
              <button data-action="qty" data-id="${p.id}" data-variant="${esc(i.variant)}" data-delta="-1" aria-label="کاهش تعداد">${icon("minus", "icon icon-sm")}</button>
            </span>
            <button class="btn btn-ghost btn-sm" data-action="remove-cart" data-id="${p.id}" data-variant="${esc(i.variant)}">${icon("trash", "icon icon-sm")} حذف</button>
            <button class="btn btn-ghost btn-sm" data-action="save-later" data-id="${p.id}" data-variant="${esc(i.variant)}">${icon("heart", "icon icon-sm")} انتقال به علاقه‌مندی‌ها</button>
          </div>
        </div>
        <div class="cart-side">
          <b>${money(p.price * i.qty)}</b>
          ${p.discount ? `<div class="old-price">${faNum(p.oldPrice * i.qty)}</div><span class="discount">${percent(p.discount)}</span>` : ""}
        </div>
      </article>`;
    }).join("");

    const suggestions = S.products.filter((p) => p.stock > 0 && !S.cart.some((i) => i.id === p.id))
      .sort((a, b) => b.rating - a.rating).slice(0, 8);

    const body = `
      ${ui.breadcrumbs([{ label: "A-Shop", href: "#/" }, { label: "سبد خرید" }])}
      <h1 class="page-title">سبد خرید <span class="page-title-count">${faNum(A.cart.count())} کالا</span></h1>
      <div class="two-col">
        <section class="panel cart-panel">
          ${items}
          <form id="coupon-form" class="inline-form coupon-form">
            <input class="input" name="code" placeholder="کد تخفیف؛ مثلاً ASHOP10" value="${esc(S.coupon || "")}" aria-label="کد تخفیف">
            <button class="btn">اعمال کد</button></form>
          <p class="form-hint">کدهای فعال نمایشی: <bdi>ASHOP10</bdi>، <bdi>WELCOME5</bdi>، <bdi>STUDENT15</bdi></p>
        </section>
        ${ui.summaryBox('<a class="btn btn-primary btn-block btn-buy" href="#/checkout">ادامه و ثبت سفارش</a>')}
      </div>
      ${ui.rail({ title: `${icon("sparkle", "icon")} مکمل خرید شما`, sub: "کالاهای محبوب که در سبد ندارید", items: suggestions })}`;

    return ui.page(body);
  }

  A.views.cart = cartView;
})();
