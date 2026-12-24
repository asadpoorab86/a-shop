/* A-Shop view — 404. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const icon = A.icon;
  const ui = A.ui;

  function notFoundView() {
    return ui.page(`
      <div class="panel empty-page notfound-panel">
        <div class="not-found-code" dir="ltr">404</div>
        <h1>صفحه پیدا نشد</h1>
        <p>نشانی واردشده وجود ندارد یا جابه‌جا شده است.</p>
        <div class="empty-actions">
          <a class="btn btn-primary" href="#/">${icon("home", "icon icon-sm")} بازگشت به خانه</a>
          <a class="btn" href="#/catalog">${icon("grid", "icon icon-sm")} مشاهده کالاها</a>
        </div>
      </div>`);
  }

  A.views.notfound = notFoundView;
})();
