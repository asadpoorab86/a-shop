/* A-Shop view — catalog. URL is the source of truth: cat, q, brand, min, max,
   stock, discount, rating, sort, page. Filter controls just rewrite the hash. */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});
  const { esc, faNum } = A.utils;
  const S = A.state;
  const icon = A.icon;
  const ui = A.ui;

  const PAGE_SIZE = 12;
  const SORTS = [["popular", "محبوب‌ترین"], ["sold", "پرفروش‌ترین"], ["newest", "جدیدترین"], ["cheap", "ارزان‌ترین"],
    ["expensive", "گران‌ترین"], ["rating", "بیشترین امتیاز"], ["discount", "بیشترین تخفیف"]];

  function syncFromParams(params) {
    const f = S.catalog;
    if (![...params.keys()].length) {
      Object.assign(f, { q: "", cat: "", brands: [], min: "", max: "", stock: false, discount: false, rating: 0, sort: "popular", page: 1 });
      return;
    }
    if (params.has("q")) f.q = params.get("q") || "";
    if (params.has("cat")) f.cat = params.get("cat") || "";
    if (params.has("brand")) f.brands = (params.get("brand") || "").split(",").filter(Boolean);
    if (params.has("discount")) f.discount = params.get("discount") === "1";
    if (params.has("stock")) f.stock = params.get("stock") === "1";
    if (params.has("rating")) f.rating = Number(params.get("rating")) || 0;
    if (params.has("min")) f.min = params.get("min") || "";
    if (params.has("max")) f.max = params.get("max") || "";
    if (params.has("sort")) f.sort = params.get("sort");
    f.page = Math.max(1, Number(params.get("page")) || 1);
  }

  function toHash(f) {
    const q = new URLSearchParams();
    if (f.cat) q.set("cat", f.cat);
    if (f.q) q.set("q", f.q);
    if (f.brands.length) q.set("brand", f.brands.join(","));
    if (f.min) q.set("min", f.min);
    if (f.max) q.set("max", f.max);
    if (f.stock) q.set("stock", "1");
    if (f.discount) q.set("discount", "1");
    if (f.rating) q.set("rating", "4.5");
    if (f.sort && f.sort !== "popular") q.set("sort", f.sort);
    if (f.page > 1) q.set("page", String(f.page));
    const s = q.toString();
    return "#/catalog" + (s ? "?" + s : "");
  }

  function filtered() {
    const f = S.catalog;
    let items = S.products.filter((p) => p.isActive !== false);
    if (f.cat) items = items.filter((p) => p.category === f.cat);
    if (f.brands.length) items = items.filter((p) => f.brands.includes(p.brandId));
    if (f.q) {
      const q = f.q.trim().toLowerCase();
      items = items.filter((p) => (p.name + " " + p.brand + " " + p.categoryName + " " + p.tags.join(" ")).toLowerCase().includes(q));
    }
    if (f.min) items = items.filter((p) => p.price >= Number(f.min));
    if (f.max) items = items.filter((p) => p.price <= Number(f.max));
    if (f.stock) items = items.filter((p) => p.stock > 0);
    if (f.discount) items = items.filter((p) => p.discount > 0);
    if (f.rating) items = items.filter((p) => p.rating >= Number(f.rating));
    const sorters = {
      popular: (a, b) => b.reviewsCount - a.reviewsCount, sold: (a, b) => b.sold - a.sold,
      newest: (a, b) => String(b.sku).localeCompare(String(a.sku)),
      cheap: (a, b) => a.price - b.price, expensive: (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating, discount: (a, b) => b.discount - a.discount
    };
    return items.sort(sorters[f.sort] || sorters.popular);
  }

  function filterPanel() {
    const f = S.catalog;
    const countIn = (id) => S.products.filter((p) => p.category === id).length;
    return `
    <aside class="filters" id="filters-panel" aria-label="فیلترهای کاتالوگ">
      <div class="filters-head"><h3>${icon("sliders")} فیلترها</h3>
        <button class="icon-btn" data-action="toggle-filters" aria-label="بستن فیلترها">${icon("x")}</button></div>
      <div class="filter-group"><h4>دسته‌بندی</h4>
        <label class="check"><input type="radio" name="f-cat" data-filter-cat="" ${!f.cat ? "checked" : ""}> همه دسته‌ها</label>
        ${S.categories.map((c) => `<label class="check"><input type="radio" name="f-cat" data-filter-cat="${c.id}" ${f.cat === c.id ? "checked" : ""}> ${esc(c.name)}
          <span class="check-count">${faNum(countIn(c.id))}</span></label>`).join("")}</div>
      <div class="filter-group"><h4>برند</h4><div class="brand-filter-list">
        ${S.brands.map((b) => `<label class="check"><input type="checkbox" data-filter-brand="${b.id}" ${f.brands.includes(b.id) ? "checked" : ""}>
          <span dir="ltr">${esc(b.name)}</span></label>`).join("")}</div></div>
      <div class="filter-group"><h4>محدوده قیمت (تومان)</h4><div class="range-row">
        <input class="input" data-filter-min type="number" min="0" placeholder="از" value="${esc(f.min)}" aria-label="حداقل قیمت">
        <input class="input" data-filter-max type="number" min="0" placeholder="تا" value="${esc(f.max)}" aria-label="حداکثر قیمت"></div></div>
      <div class="filter-group filter-toggles">
        <label class="check"><input type="checkbox" data-filter-toggle="stock" ${f.stock ? "checked" : ""}> فقط کالاهای موجود</label>
        <label class="check"><input type="checkbox" data-filter-toggle="discount" ${f.discount ? "checked" : ""}> فقط تخفیف‌دارها</label>
        <label class="check"><input type="checkbox" data-filter-toggle="rating" ${f.rating ? "checked" : ""}> امتیاز ۴٫۵ به بالا</label></div>
      <button class="btn btn-ghost btn-block" data-action="clear-filters">${icon("x", "icon icon-sm")} حذف همه فیلترها</button>
    </aside>`;
  }

  function catalogView(params) {
    syncFromParams(params);
    const f = S.catalog;
    const items = filtered();
    const visible = items.slice(0, f.page * PAGE_SIZE);
    const restCount = items.length - visible.length;
    const catName = S.categories.find((c) => c.id === f.cat)?.name;

    const chips = [];
    if (catName) chips.push({ key: "cat", label: catName });
    f.brands.forEach((id) => {
      const b = S.brands.find((x) => x.id === id);
      if (b) chips.push({ key: "brand:" + id, label: b.name });
    });
    if (f.q) chips.push({ key: "q", label: "جستجو: " + f.q });
    if (f.discount) chips.push({ key: "discount", label: "فقط تخفیف‌دارها" });
    if (f.stock) chips.push({ key: "stock", label: "فقط موجودها" });
    if (f.rating) chips.push({ key: "rating", label: "امتیاز ۴٫۵ به بالا" });
    if (f.min || f.max) chips.push({ key: "price", label: "محدوده قیمت" });

    const sort = (s) => {
      const nf = { ...f, sort: s, page: 1 };
      return toHash({ ...nf, brands: f.brands });
    };

    const body = `
      ${ui.breadcrumbs([{ label: "A-Shop", href: "#/" }, { label: "کالای دیجیتال", href: "#/catalog" }, ...(catName ? [{ label: catName }] : []), ...(f.q ? [{ label: "جستجو: " + f.q }] : [])])}
      <div class="catalog-layout">
        <div class="filters-scrim" data-action="toggle-filters"></div>
        ${filterPanel()}
        <section class="catalog-main">
          <div class="catalog-head">
            <div class="catalog-title">
              <button class="btn btn-sm filters-fab" data-action="toggle-filters">${icon("sliders", "icon icon-sm")} فیلترها${chips.length ? ` <span class="filters-fab-count">${faNum(chips.length)}</span>` : ""}</button>
              <h1>${catName ? esc(catName) : f.q ? `نتایج جستجو برای «${esc(f.q)}»` : "همه کالاها"}</h1>
              <span class="result-count">${faNum(items.length)} کالا</span>
            </div>
            ${chips.length ? `<div class="active-chips">${chips.map((c) =>
              `<button class="active-chip" data-action="remove-chip" data-chip="${esc(c.key)}">${esc(c.label)} ${icon("x", "icon icon-xs")}</button>`).join("")}
              <button class="active-chip active-chip-clear" data-action="clear-filters">حذف همه</button></div>` : ""}
            <div class="sort-row"><span class="sort-label">مرتب‌سازی:</span>
              <div class="sort-pills">${SORTS.map((s) =>
                `<a class="sort-btn ${f.sort === s[0] ? "active" : ""}" href="${sort(s[0])}">${s[1]}</a>`).join("")}</div></div>
          </div>
          ${visible.length ? `<div class="product-grid">${visible.map((p) => ui.productCard(p)).join("")}</div>`
            : `<div class="panel empty-page">${ui.emptyState({
                ic: "search", title: "کالایی پیدا نشد",
                text: "فیلترها را کمتر کنید یا عبارت دیگری جستجو کنید.",
                actions: `<button class="btn btn-primary" data-action="clear-filters">حذف فیلترها</button>`
              })}</div>`}
          ${restCount > 0 ? `<div class="load-more">
            <button class="btn btn-lg" data-action="load-more">${icon("refresh", "icon icon-sm")} نمایش ${faNum(Math.min(PAGE_SIZE, restCount))} کالای بیشتر
              <small>(${faNum(restCount)} کالای دیگر)</small></button></div>` : ""}
        </section>
      </div>`;

    return ui.page(body, { active: "catalog" });
  }

  A.views.catalog = catalogView;
  A.catalogHash = toHash;
  A.catalogSync = syncFromParams;
})();
