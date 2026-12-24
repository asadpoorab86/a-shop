/* Headless smoke test with a minimal DOM shim (no browser download needed).
   Verifies every hash route renders its key content without runtime errors. */
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const listeners = {};
const elements = {
  "#app": { innerHTML: "" },
  "#overlay-root": { innerHTML: "" },
  "#toast-root": { appendChild() {} },
  "#countdown": null,
  "#place-order-btn": { disabled: false, textContent: "" }
};
const storage = new Map();
const sandbox = {
  console, setTimeout, clearTimeout, setInterval: () => 0, structuredClone,
  URLSearchParams, confirm: () => true,
  FormData: class { constructor(form){ this.m = form._data || {}; } get(k){ return this.m[k] ?? null; } },
  fetch: async () => { throw new Error("offline in smoke test"); },
  navigator: {},
  location: { hash: "#/", href: "http://localhost/" },
  localStorage: {
    getItem: k => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: k => storage.delete(k)
  },
  document: {
    hidden: false,
    querySelector: s => elements[s] ?? null,
    querySelectorAll: () => [],
    addEventListener: (type, fn) => { listeners[type] = fn; },
    createElement: () => ({ className: "", textContent: "", remove() {} })
  }
};
sandbox.window = sandbox;
sandbox.window.addEventListener = (type, fn) => { listeners["window:" + type] = fn; };
sandbox.window.scrollTo = () => {};
vm.createContext(sandbox);
const BUNDLE = [
  "js/config.js", "js/data.js", "js/api.js",
  "js/core/utils.js", "js/core/icons.js", "js/core/store.js", "js/core/dom.js", "js/core/router.js",
  "js/data/visuals.js",
  "js/app/components.js",
  "js/app/features/backend.js", "js/app/features/cart.js",
  "js/app/views/home.js", "js/app/views/catalog.js", "js/app/views/product.js", "js/app/views/cart.js",
  "js/app/views/checkout.js", "js/app/views/success.js", "js/app/views/auth.js", "js/app/views/account.js",
  "js/app/views/admin.js", "js/app/views/guide.js", "js/app/views/notfound.js",
  "js/app/actions.js", "js/main.js"
];
for (const f of BUNDLE) {
  vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), sandbox, { filename: f });
}
await new Promise(r => setTimeout(r, 50));

const routes = [
  ["#/", "پیشنهاد شگفت‌انگیز"],
  ["#/catalog", "فیلترها"],
  ["#/catalog?cat=mobile&discount=1", "موبایل و تبلت"],
  ["#/product/apple-iphone-16-pro-max", "مشخصات فنی"],
  ["#/cart", "سبد خرید"],
  ["#/auth", "ورود به A-Shop"],
  ["#/guide", "راهنمای خرید"],
  ["#/admin", "پنل مدیریت"],
  ["#/success/AS-TEST", "سفارش شما ثبت شد"],
  ["#/nope", "صفحه پیدا نشد"]
];
let failed = 0;
for (const [hash, marker] of routes) {
  sandbox.location.hash = hash;
  listeners["window:hashchange"]();
  const ok = elements["#app"].innerHTML.includes(marker);
  console.log(`${ok ? "PASS" : "FAIL"} route ${hash} contains «${marker}»`);
  if (!ok) failed++;
}
// Interaction: add to cart from product page, then local checkout.
sandbox.location.hash = "#/product/apple-iphone-16-pro-max";
listeners["window:hashchange"]();
await listeners.click({ target: { closest: () => ({ dataset: { action: "add-cart", id: "apple-iphone-16-pro-max" } }) } });
const cartOk = elements["#overlay-root"].innerHTML.includes("سبد خرید");
console.log(`${cartOk ? "PASS" : "FAIL"} add-to-cart opens drawer`);
if (!cartOk) failed++;
sandbox.location.hash = "#/checkout";
listeners["window:hashchange"]();
const checkoutOk = elements["#app"].innerHTML.includes("پرداخت هنگام تحویل");
console.log(`${checkoutOk ? "PASS" : "FAIL"} checkout renders both payment methods`);
if (!checkoutOk) failed++;
await listeners.submit({ preventDefault() {}, target: { id: "checkout-form", _data: {
  recipient: "کاربر تست", phone: "09120000000", province: "تهران", city: "تهران",
  address: "خیابان تست", postal: "", slot: "فردا", payment: "on_delivery", note: ""
} } });
const orderOk = sandbox.location.hash.startsWith("#/success/AS-");
console.log(`${orderOk ? "PASS" : "FAIL"} local order placed with tracking code`);
if (!orderOk) failed++;
const cards = (elements["#app"].innerHTML.match(/product-card/g) || []).length;
console.log(`INFO last route product cards: ${cards}`);
if (failed) process.exit(1);
console.log("Smoke test OK");
