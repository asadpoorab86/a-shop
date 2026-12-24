/* A-Shop core — hash router with route table, URL params and named routes.
   URL is the source of truth for view state (catalog filters, product id). */
(function () {
  "use strict";
  const A = (window.AShop = window.AShop || {});

  const router = {
    table: [],
    current: null,

    add(pattern, name, handler, title) {
      router.table.push({
        parts: pattern.split("/").filter(Boolean),
        name, handler, title
      });
      return router;
    },

    parse() {
      const raw = (location.hash || "#/").replace(/^#/, "");
      const [path, query] = raw.split("?");
      return { parts: path.split("/").filter(Boolean), params: new URLSearchParams(query || ""), raw };
    },

    resolve() {
      const { parts, params } = router.parse();
      for (const r of router.table) {
        if (r.parts.length !== parts.length) continue;
        const vars = {};
        let ok = true;
        r.parts.forEach((seg, i) => {
          if (seg.startsWith(":")) vars[seg.slice(1)] = decodeURIComponent(parts[i]);
          else if (seg !== parts[i]) ok = false;
        });
        if (ok) return { name: r.name, handler: r.handler, title: r.title, params, vars, parts };
      }
      return null;
    },

    titleFor(match) {
      if (!match || !match.title) return "A-Shop | فروشگاه اینترنتی کالای دیجیتال";
      return typeof match.title === "function" ? match.title(match.vars, match.params) : match.title;
    }
  };

  A.router = router;
})();
