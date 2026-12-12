/* Arianet BaaS client via direct fetch (Supabase-compatible REST/Auth).
   No CDN dependency, so it keeps working on GitHub Pages and in Iran. */
(function () {
  "use strict";
  const cfg = window.ASHOP_CONFIG || {};
  const SESSION_KEY = "ashop_session_v1";
  let session = null;
  try { session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch (_) { session = null; }

  const configured = () => Boolean(cfg.backendUrl && cfg.anonKey && !String(cfg.anonKey).includes("__ARIANET"));
  const saveSession = (s) => {
    session = s || null;
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  };

  async function request(path, options = {}) {
    if (!configured()) throw new Error("backend_not_configured");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeout || 12000);
    const headers = Object.assign({
      apikey: cfg.anonKey,
      "Content-Type": "application/json"
    }, options.headers || {});
    if (session && session.access_token && !options.anonOnly) {
      headers.Authorization = "Bearer " + session.access_token;
    }
    try {
      let res = await fetch(cfg.backendUrl + path, {
        method: options.method || "GET",
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: controller.signal
      });
      // One refresh-and-retry for expired access tokens.
      if (res.status === 401 && session && session.refresh_token && !options._retried && !path.startsWith("/auth/")) {
        await refresh();
        return request(path, Object.assign({}, options, { _retried: true }));
      }
      const text = await res.text();
      let data = null;
      if (text) { try { data = JSON.parse(text); } catch (_) { data = text; } }
      if (!res.ok) {
        const msg = (data && (data.message || data.msg || data.error_description || data.error)) || ("HTTP " + res.status);
        const err = new Error(msg);
        err.status = res.status; err.data = data;
        throw err;
      }
      return data;
    } finally { clearTimeout(timer); }
  }

  async function refresh() {
    if (!session || !session.refresh_token) throw new Error("no_refresh_token");
    const data = await request("/auth/v1/token?grant_type=refresh_token", {
      method: "POST", anonOnly: true, body: { refresh_token: session.refresh_token }
    });
    saveSession(data);
    return data;
  }

  async function ensureFreshSession() {
    if (!session) return null;
    const exp = session.expires_at ? session.expires_at * 1000 : 0;
    if (exp && exp - Date.now() < 60000 && session.refresh_token) {
      try { await refresh(); } catch (_) { saveSession(null); }
    }
    return session;
  }

  const auth = {
    async signUp(email, password, displayName) {
      const data = await request("/auth/v1/signup", {
        method: "POST", anonOnly: true,
        body: { email, password, data: { display_name: displayName || "" } }
      });
      if (data && data.access_token) saveSession(data);
      return data;
    },
    async signIn(email, password) {
      const data = await request("/auth/v1/token?grant_type=password", {
        method: "POST", anonOnly: true, body: { email, password }
      });
      saveSession(data);
      return data;
    },
    async sendOtp(phone) {
      return request("/auth/v1/otp", { method: "POST", anonOnly: true, body: { phone, create_user: true } });
    },
    async verifyOtp(phone, token) {
      const data = await request("/auth/v1/verify", {
        method: "POST", anonOnly: true, body: { type: "sms", phone, token }
      });
      saveSession(data);
      return data;
    },
    async signOut() {
      try {
        if (session) await request("/auth/v1/logout?scope=local", { method: "POST", body: {} });
      } catch (_) { /* local sign-out still applies */ }
      saveSession(null);
    },
    async user() {
      await ensureFreshSession();
      if (!session) return null;
      return request("/auth/v1/user");
    }
  };

  const rest = {
    select(table, query = "select=*") { return request(`/rest/v1/${table}?${query}`); },
    insert(table, rows, prefer = "return=representation") {
      return request(`/rest/v1/${table}`, { method: "POST", body: rows, headers: { Prefer: prefer } });
    },
    upsert(table, rows, onConflict) {
      const q = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : "";
      return request(`/rest/v1/${table}${q}`, {
        method: "POST", body: rows,
        headers: { Prefer: "resolution=merge-duplicates,return=representation" }
      });
    },
    update(table, filter, patch) {
      return request(`/rest/v1/${table}?${filter}`, {
        method: "PATCH", body: patch, headers: { Prefer: "return=representation" }
      });
    },
    remove(table, filter) {
      return request(`/rest/v1/${table}?${filter}`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
    },
    rpc(fn, args) { return request(`/rest/v1/rpc/${fn}`, { method: "POST", body: args || {} }); }
  };

  window.AShopAPI = {
    configured, request, auth, rest, ensureFreshSession,
    get session() { return session; },
    get userId() { return session && session.user ? session.user.id : null; },
    clearSession: () => saveSession(null)
  };
})();
