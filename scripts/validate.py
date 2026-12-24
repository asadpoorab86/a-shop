#!/usr/bin/env python3
"""Static validation for A-Shop (no network, no secrets printed)."""
import json, re, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
errors = []
def check(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg)
    if not cond: errors.append(msg)

JS_FILES = sorted(
    [ROOT/"js"/p for p in ["config.js","data.js","api.js"]] +
    [p for p in (ROOT/"js").rglob("*.js") if p.name not in {"config.js","data.js","api.js"}]
)

for f in ["index.html","css/styles.css","js/config.js","js/data.js","js/api.js","js/main.js",
          "backend/schema.sql","backend/seed.sql","backend/README.md","README.md"]:
    check((ROOT/f).exists(), f"exists {f}")

for f in JS_FILES:
    r = subprocess.run(["node","--check",str(f)],capture_output=True,text=True)
    check(r.returncode==0, f"node --check {f.relative_to(ROOT)}")

data_js = (ROOT/"js/data.js").read_text(encoding="utf-8")
data = json.loads(data_js.split("=",1)[1].rstrip().rstrip(";"))
check(len(data["products"])==72, "72 products")
check(len({p["id"] for p in data["products"]})==72, "unique product ids")
check(len({p["sku"] for p in data["products"]})==72, "unique SKUs")
check(len(data["categories"])==7, "7 categories")
check(all(p["price"]>0 and p["stock"]>=0 for p in data["products"]), "valid prices/stock")
check(any(p["stock"]==0 for p in data["products"]), "some out-of-stock products")
check(len(data["reviews"])>=72, "seed reviews present")

schema=(ROOT/"backend/schema.sql").read_text(encoding="utf-8").lower()
for token in ["enable row level security","create policy","place_order","is_admin","for update"]:
    check(token in schema, f"schema contains {token}")
seed=(ROOT/"backend/seed.sql").read_text(encoding="utf-8")
check(seed.count("insert into public.products")==72, "seed has 72 product inserts")

config=(ROOT/"js/config.js").read_text(encoding="utf-8")
check("mdqvzuecofbqrvex4wmj.baas.arianet.app" in config, "Arianet endpoint configured")
check("__ARIANET_ANON_KEY__" not in config, "anon key placeholder replaced")
all_text="".join(p.read_text(encoding="utf-8",errors="ignore") for p in ROOT.rglob("*") if p.is_file() and p.suffix in {".js",".html",".md",".sql",".css"})
check("service_role" not in (ROOT/"js/config.js").read_text(encoding="utf-8"), "no service key in config")
check("digikala.com" not in all_text.lower().replace("digikala-like",""), "no hotlinked Digikala assets")
print(f"\n{len(errors)} failure(s)")
sys.exit(1 if errors else 0)
