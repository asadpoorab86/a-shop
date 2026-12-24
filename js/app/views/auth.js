/* A-Shop view — auth: email/password, SMS OTP, demo login. Form ids as v1. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const icon = A.icon;
  const ui = A.ui;
  const { photo } = A.visuals;

  function authView() {
    if (A.state.user) { location.hash = "#/account"; return ""; }
    return ui.page(`
      <section class="panel auth-wrap">
        <div class="auth-visual">${photo("hero-flatlay.webp", "خرید کالای دیجیتال از A-Shop")}
          <div class="auth-visual-copy"><span class="logo-mark">${icon("bolt", "icon logo-bolt")}</span>
            <h2>خرید هوشمند کالای دیجیتال</h2>
            <p>گارانتی معتبر، ارسال سریع و پرداخت هنگام تحویل؛ بدون درگاه آنلاین.</p>
            <ul class="buy-trust buy-trust-light">
              <li>${icon("shield", "icon icon-sm")} ضمانت اصالت کالا</li>
              <li>${icon("truck", "icon icon-sm")} ارسال به سراسر ایران</li>
              <li>${icon("refresh", "icon icon-sm")} ۷ روز مهلت بازگشت</li>
            </ul></div>
        </div>
        <div class="auth-form-side">
          <div class="auth-head"><h1>ورود به A-Shop</h1>
            <p>برای خرید سریع‌تر، پیگیری سفارش و علاقه‌مندی‌ها وارد شوید.</p></div>
          <div class="tabs">
            <button class="active" data-action="auth-tab" data-tab="email">${icon("mail", "icon icon-sm")} ایمیل و رمز</button>
            <button data-action="auth-tab" data-tab="otp">${icon("phone", "icon icon-sm")} موبایل و کد پیامکی</button>
          </div>
          <div id="auth-email">
            <form id="login-form">
              <label class="field"><span>ایمیل</span><input class="input" name="email" type="email" required dir="ltr" autocomplete="email"></label>
              <label class="field field-gap"><span>رمز عبور</span><input class="input" name="password" type="password" required minlength="6" dir="ltr" autocomplete="current-password"></label>
              <button class="btn btn-primary btn-block btn-buy field-gap">ورود</button>
            </form>
            <div class="auth-divider"><span>حساب ندارید؟</span></div>
            <form id="signup-form">
              <h3 class="auth-subtitle">ساخت حساب جدید</h3>
              <label class="field"><span>نام و نام خانوادگی</span><input class="input" name="name" required autocomplete="name"></label>
              <label class="field field-gap"><span>ایمیل</span><input class="input" name="email" type="email" required dir="ltr" autocomplete="email"></label>
              <label class="field field-gap"><span>رمز عبور</span><input class="input" name="password" type="password" required minlength="8" dir="ltr" autocomplete="new-password"></label>
              <button class="btn btn-block field-gap">ثبت‌نام</button>
            </form>
          </div>
          <div id="auth-otp" hidden>
            <form id="otp-send-form">
              <label class="field"><span>شماره موبایل</span>
                <input class="input" name="phone" required inputmode="tel" placeholder="09123456789" dir="ltr" autocomplete="tel"></label>
              <button class="btn btn-primary btn-block btn-buy field-gap">ارسال کد پیامکی</button>
              <p class="form-hint">در پلن رایگان، ماهانه ۱۰ پیامک OTP فعال است؛ برای ارائه، حساب آزمایشی آماده توصیه می‌شود.</p>
            </form>
            <form id="otp-verify-form" hidden>
              <label class="field"><span>کد ۶ رقمی</span>
                <input class="input input-otp" name="token" required inputmode="numeric" maxlength="6" dir="ltr" autocomplete="one-time-code"></label>
              <button class="btn btn-primary btn-block btn-buy field-gap">تأیید و ورود</button>
            </form>
          </div>
          <div class="auth-divider"><span>یا</span></div>
          <button class="btn btn-block" data-action="demo-login">${icon("user", "icon icon-sm")} ورود با حساب آزمایشی استاد</button>
          <p class="form-hint form-hint-center">حساب آزمایشی واقعی پس از اجرای SQL در پنل آریانت ساخته می‌شود؛ اگر بک‌اند در دسترس نباشد، ورود نمایشی محلی فعال می‌شود.</p>
        </div>
      </section>`);
  }

  A.views.auth = authView;
})();
