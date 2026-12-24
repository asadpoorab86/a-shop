/* A-Shop view — checkout: delivery steps, address form, payment methods,
   order items and sticky summary. Same form ids/fields contract as v1. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const { esc, faNum, money } = A.utils;
  const S = A.state;
  const { visual } = A.visuals;
  const icon = A.icon;
  const ui = A.ui;

  function checkoutView() {
    if (!S.cart.length) { location.hash = "#/cart"; return ""; }
    const a = S.addresses[0] || {};
    const name = S.profile?.display_name || S.user?.displayName || "";

    const body = `
      ${ui.breadcrumbs([{ label: "A-Shop", href: "#/" }, { label: "سبد خرید", href: "#/cart" }, { label: "ثبت سفارش" }])}
      <div class="steps" aria-label="مراحل خرید">
        <span class="step step-done">${icon("check", "icon icon-sm")} سبد خرید</span>
        <span class="step active"><span class="step-num">۲</span> اطلاعات ارسال و پرداخت</span>
        <span class="step"><span class="step-num">۳</span> ثبت نهایی</span></div>
      ${S.user ? "" : `<div class="panel notice-panel">${icon("info")}
        <span>برای ثبت سفارش واقعی وارد حساب شوید. <a href="#/auth">ورود یا ثبت‌نام</a>
        <small>(در حالت نمایشی محلی، سفارش مهمان هم ثبت می‌شود.)</small></span></div>`}
      <form id="checkout-form"><div class="two-col">
        <section class="panel checkout-panel">
          <h2 class="panel-title">${icon("pin")} نشانی و زمان ارسال</h2>
          <div class="form-grid">
            <label class="field"><span>نام گیرنده *</span><input class="input" name="recipient" required value="${esc(a.recipient || name)}"></label>
            <label class="field"><span>شماره موبایل *</span><input class="input" name="phone" required inputmode="tel" placeholder="0912..." value="${esc(a.phone || S.profile?.phone || "")}"></label>
            <label class="field"><span>استان</span><input class="input" name="province" value="${esc(a.province || "")}"></label>
            <label class="field"><span>شهر *</span><input class="input" name="city" required value="${esc(a.city || "")}"></label>
            <label class="field full"><span>نشانی کامل *</span><textarea class="input" name="address" required rows="2">${esc(a.address || "")}</textarea></label>
            <label class="field"><span>کد پستی</span><input class="input" name="postal" inputmode="numeric" value="${esc(a.postal_code || a.postal || "")}"></label>
            <label class="field"><span>زمان ارسال</span><select class="input" name="slot">
              <option>فردا، ساعت ۹ تا ۱۲</option><option>فردا، ساعت ۱۲ تا ۱۵</option>
              <option>فردا، ساعت ۱۵ تا ۱۸</option><option>پس‌فردا، ساعت ۹ تا ۱۲</option></select></label>
            <label class="field full"><span>توضیح سفارش</span><input class="input" name="note" placeholder="اختیاری"></label>
          </div>
          <h3 class="panel-subtitle">${icon("wallet")} روش پرداخت</h3>
          <div class="form-grid">
            <label class="radio-card"><input type="radio" name="payment" value="on_delivery" checked>
              <span class="radio-icon">${icon("card")}</span>
              <span><b>پرداخت هنگام تحویل</b><small>نقدی یا کارت‌خوان نزد مأمور ارسال</small></span>
              <span class="radio-check">${icon("check", "icon icon-sm")}</span></label>
            <label class="radio-card"><input type="radio" name="payment" value="store_contact">
              <span class="radio-icon">${icon("headset")}</span>
              <span><b>ثبت سفارش و تماس فروشگاه</b><small>کارشناس A-Shop برای هماهنگی تماس می‌گیرد</small></span>
              <span class="radio-check">${icon("check", "icon icon-sm")}</span></label>
          </div>
          <h3 class="panel-subtitle">${icon("package")} کالاهای سفارش</h3>
          <div class="checkout-items">${S.cart.map((i) => {
            const p = A.cart.byId(i.id);
            return p ? `<div class="checkout-item">
              <a class="checkout-thumb" href="#/product/${p.id}">${visual(p)}</a>
              <span class="checkout-item-name"><bdi>${esc(p.name)}</bdi><small>تعداد: ${faNum(i.qty)}</small></span>
              <b>${money(p.price * i.qty)}</b></div>` : "";
          }).join("")}</div>
        </section>
        ${ui.summaryBox('<button class="btn btn-primary btn-block btn-buy" type="submit" id="place-order-btn">ثبت نهایی سفارش</button>')}
      </div></form>`;

    return ui.page(body);
  }

  A.views.checkout = checkoutView;
})();
