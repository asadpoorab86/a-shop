/* A-Shop view — order success: animated check, confetti, copyable tracking code. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const { esc, faNum, money } = A.utils;
  const S = A.state;
  const icon = A.icon;
  const ui = A.ui;

  function successView(_params, vars) {
    const code = vars.code || "";
    const order = S.orders.find((o) => o.tracking_code === code || o.trackingCode === code);
    return ui.page(`
      <section class="panel success-panel">
        <div class="confetti" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i style="--i:${i}"></i>`).join("")}</div>
        <span class="success-icon">${icon("check")}</span>
        <h1>سفارش شما ثبت شد</h1>
        <p class="success-sub">از خرید شما سپاسگزاریم. کد پیگیری سفارش را نگه دارید:</p>
        <div class="tracking-code-wrap">
          <div class="tracking-code" dir="ltr">${esc(code)}</div>
          <button class="btn btn-sm" data-action="copy-text" data-text="${esc(code)}" aria-label="کپی کد پیگیری">${icon("copy", "icon icon-sm")} کپی</button>
        </div>
        ${order ? `<div class="success-rows">
          <div class="summary-row"><span>مبلغ سفارش</span><b>${money(order.total)}</b></div>
          <div class="summary-row"><span>روش پرداخت</span><b>${order.payment_method === "store_contact" ? "تماس فروشگاه" : "پرداخت هنگام تحویل"}</b></div>
        </div>` : ""}
        <p class="form-hint">وضعیت سفارش را در حساب کاربری دنبال کنید. برای پرداخت هنگام تحویل، مبلغ را آماده داشته باشید.</p>
        <div class="success-actions">
          <a class="btn btn-primary" href="#/account/orders">مشاهده سفارش‌ها</a>
          <a class="btn" href="#/">بازگشت به فروشگاه</a>
        </div>
      </section>`);
  }

  A.views.success = successView;
})();
