#!/usr/bin/env python3
"""Single source of truth for A-Shop fallback catalog and backend seed SQL.
Run: python3 scripts/generate_catalog.py
"""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

CATEGORIES = [
    ("mobile", "موبایل و تبلت", "phone", 356),
    ("laptop", "لپ‌تاپ و کامپیوتر", "laptop", 222),
    ("audio", "هدفون و اسپیکر", "headphones", 278),
    ("watch", "ساعت هوشمند", "watch", 174),
    ("gaming", "کنسول و گیمینگ", "console", 258),
    ("camera", "دوربین و تصویربرداری", "camera", 198),
    ("accessory", "لوازم جانبی", "accessory", 28),
]
CAT = {c[0]: c for c in CATEGORIES}

# brand, model, category, price(Toman), discount%, stock, rating, variant-label, key-spec
RAW = [
# mobile/tablet 12
("Apple","iPhone 16 Pro Max","mobile",118900000,6,14,4.8,"256 گیگابایت","تراشه A18 Pro، نمایشگر 6.9 اینچ"),
("Samsung","Galaxy S25 Ultra","mobile",104500000,9,18,4.8,"256 گیگابایت","قلم S Pen، دوربین 200 مگاپیکسل"),
("Xiaomi","15 Pro","mobile",58900000,12,22,4.6,"512 گیگابایت","دوربین لایکا، شارژ 90 وات"),
("Apple","iPhone 16","mobile",78900000,5,11,4.7,"128 گیگابایت","تراشه A18، دوربین 48 مگاپیکسل"),
("Samsung","Galaxy A56 5G","mobile",32900000,14,35,4.5,"256 گیگابایت","نمایشگر AMOLED، مقاومت IP67"),
("Xiaomi","Redmi Note 14 Pro","mobile",21900000,16,42,4.4,"256 گیگابایت","دوربین 200 مگاپیکسل، شارژ 45 وات"),
("Nothing","Phone (3a) Pro","mobile",36900000,8,9,4.5,"256 گیگابایت","رابط Glyph، دوربین پریسکوپی"),
("Google","Pixel 9 Pro","mobile",84900000,7,7,4.7,"256 گیگابایت","هوش مصنوعی Gemini، دوربین حرفه‌ای"),
("Apple","iPad Air M3 11","mobile",64900000,6,10,4.8,"128 گیگابایت Wi-Fi","تراشه M3، پشتیبانی Apple Pencil Pro"),
("Samsung","Galaxy Tab S10+","mobile",68900000,10,8,4.7,"256 گیگابایت","نمایشگر AMOLED، قلم S Pen"),
("Xiaomi","Pad 7 Pro","mobile",31900000,13,16,4.5,"256 گیگابایت","نمایشگر 144 هرتز، شارژ 67 وات"),
("Honor","Magic7 Pro","mobile",72900000,9,6,4.6,"512 گیگابایت","دوربین 200 مگاپیکسل، باتری سیلیکون‌کربن"),
# laptop 12
("Apple","MacBook Air M3 13","laptop",94900000,7,12,4.9,"16GB / 256GB","تراشه M3، وزن 1.24 کیلوگرم"),
("Asus","ROG Zephyrus G14","laptop",142000000,8,5,4.8,"RTX 4060 / 32GB","نمایشگر OLED 165Hz، گیمینگ سبک"),
("Lenovo","Legion Pro 5","laptop",128500000,11,7,4.7,"RTX 4070 / 32GB","نمایشگر 240Hz، خنک‌کننده قدرتمند"),
("HP","Victus 15","laptop",58900000,15,15,4.4,"RTX 4050 / 16GB","مناسب بازی و کارهای گرافیکی"),
("Dell","XPS 14","laptop",119000000,6,6,4.7,"Core Ultra 7 / 32GB","بدنه آلومینیومی، نمایشگر OLED"),
("MSI","Katana 15","laptop",67900000,12,13,4.5,"RTX 4060 / 16GB","نمایشگر 144Hz، کیبورد RGB"),
("Asus","Vivobook 15","laptop",42900000,14,24,4.4,"Core i5 / 16GB","SSD یک ترابایت، مناسب دانشجویی"),
("Lenovo","IdeaPad Slim 3","laptop",34900000,13,28,4.3,"Ryzen 5 / 16GB","سبک، باتری مناسب، SSD 512GB"),
("Apple","MacBook Pro M4 14","laptop",154000000,5,4,4.9,"24GB / 512GB","تراشه M4، نمایشگر Liquid Retina XDR"),
("Samsung","Galaxy Book5 Pro","laptop",89900000,9,8,4.6,"Core Ultra 7 / 16GB","نمایشگر AMOLED، وزن سبک"),
("Acer","Nitro V 15","laptop",52900000,16,17,4.4,"RTX 4050 / 16GB","نمایشگر 165Hz، ارتقای آسان"),
("Microsoft","Surface Laptop 7","laptop",104000000,7,6,4.7,"Snapdragon X Elite","باتری طولانی، نمایشگر لمسی"),
# audio 12
("Sony","WH-1000XM5","audio",21900000,18,26,4.8,"مشکی","حذف نویز پیشرفته، 30 ساعت باتری"),
("Apple","AirPods Pro 2 USB-C","audio",15400000,12,38,4.8,"سفید","حذف نویز دوبرابر، صدای فضایی"),
("Samsung","Galaxy Buds3 Pro","audio",11900000,20,31,4.6,"نقره‌ای","صدای Hi-Fi، حذف نویز تطبیقی"),
("JBL","Charge 6","audio",9800000,15,29,4.6,"آبی","ضدآب IP67، 28 ساعت پخش"),
("Sony","WF-1000XM5","audio",13900000,17,24,4.7,"مشکی","حذف نویز، صدای Hi-Res"),
("Bose","QuietComfort Ultra","audio",24900000,10,12,4.8,"مشکی","حذف نویز ممتاز، صدای فراگیر"),
("Anker","Soundcore Liberty 4 NC","audio",5900000,22,44,4.5,"سفید","حذف نویز، 50 ساعت با کیس"),
("JBL","Flip 7","audio",7200000,14,33,4.6,"قرمز","ضدآب و ضربه، صدای قدرتمند"),
("Sennheiser","Momentum 4","audio",18900000,13,15,4.7,"سفید","60 ساعت باتری، صدای دقیق"),
("Xiaomi","Redmi Buds 6 Pro","audio",3900000,24,52,4.4,"سفید","حذف نویز 55dB، شارژ بی‌سیم"),
("Marshall","Emberton III","audio",11500000,11,18,4.7,"مشکی و طلایی","صدای 360 درجه، ضدآب IP67"),
("Edifier","W820NB Plus","audio",4700000,19,27,4.4,"طوسی","حذف نویز، 49 ساعت باتری"),
# watch 10
("Apple","Watch Series 10 46mm","watch",32900000,8,16,4.8,"GPS","نمایشگر بزرگ‌تر، حسگر خواب و قلب"),
("Samsung","Galaxy Watch7 44mm","watch",15900000,18,25,4.6,"Bluetooth","Galaxy AI، پایش انرژی بدن"),
("Xiaomi","Watch S4","watch",7900000,20,36,4.5,"نقره‌ای","نمایشگر AMOLED، 15 روز باتری"),
("Garmin","Forerunner 265","watch",24900000,9,11,4.8,"مشکی","GPS دوفرکانسه، تمرین حرفه‌ای"),
("Huawei","Watch GT 5 Pro","watch",16900000,14,19,4.6,"تیتانیوم","بدنه تیتانیوم، پایش سلامت"),
("Amazfit","GTR 4","watch",8900000,21,23,4.4,"مشکی","GPS دقیق، تماس بلوتوثی"),
("Apple","Watch Ultra 2","watch",58900000,6,7,4.9,"تیتانیوم","بدنه تیتانیوم، GPS دقیق"),
("Samsung","Galaxy Watch Ultra","watch",33900000,10,9,4.7,"LTE","بدنه تیتانیوم، مقاومت بالا"),
("Xiaomi","Smart Band 9 Pro","watch",3900000,23,48,4.4,"مشکی","نمایشگر AMOLED، GPS داخلی"),
("Honor","Watch 5","watch",6900000,17,21,4.4,"سبز","باتری 15 روزه، تماس بلوتوثی"),
# gaming 10
("Sony","PlayStation 5 Slim","gaming",44900000,9,18,4.9,"دیسک‌خور 1TB","SSD فوق‌سریع، دسته DualSense"),
("Microsoft","Xbox Series X","gaming",41900000,11,13,4.8,"1TB","قدرت 12 ترافلاپس، Quick Resume"),
("Nintendo","Switch OLED","gaming",24900000,12,20,4.8,"سفید","نمایشگر OLED، بازی دستی و تلویزیون"),
("Sony","DualSense Edge","gaming",13900000,13,22,4.7,"سفید","دسته حرفه‌ای قابل تنظیم"),
("Logitech","G Pro X Superlight 2","gaming",8900000,18,30,4.7,"مشکی","ماوس 60 گرمی، سنسور HERO 2"),
("Razer","BlackShark V2 Pro","gaming",11900000,16,17,4.6,"مشکی","هدست بی‌سیم گیمینگ، میکروفون جدا"),
("Asus","ROG Ally X","gaming",58900000,8,8,4.7,"1TB","کنسول دستی ویندوزی، باتری بزرگ"),
("Valve","Steam Deck OLED","gaming",52900000,7,6,4.8,"512GB","نمایشگر OLED، کتابخانه Steam"),
("Logitech","G915 TKL","gaming",10900000,15,19,4.6,"مشکی","کیبورد مکانیکی بی‌سیم کم‌ارتفاع"),
("Razer","Kraken V4 Pro","gaming",14900000,12,14,4.6,"مشکی","هدست OLED، لرزش لمسی"),
# camera 8
("Canon","EOS R6 Mark II","camera",118000000,7,5,4.9,"بدنه","سنسور 24.2MP، فیلم 4K60"),
("Sony","Alpha 7 IV","camera",109000000,8,6,4.9,"بدنه","سنسور 33MP، فوکوس چشمی"),
("Nikon","Z6III","camera",104000000,6,4,4.8,"بدنه","فیلم 6K RAW، منظره‌یاب روشن"),
("Fujifilm","X-T5","camera",82900000,9,7,4.8,"نقره‌ای","سنسور 40MP، شبیه‌سازی فیلم"),
("DJI","Osmo Pocket 3","camera",32900000,13,21,4.8,"Creator Combo","گیمبال سه‌محوره، فیلم 4K120"),
("GoPro","HERO13 Black","camera",27900000,15,18,4.7,"مشکی","فیلم 5.3K، ضدآب 10 متر"),
("DJI","Mini 4 Pro","camera",54900000,10,9,4.8,"Fly More Combo","وزن زیر 249 گرم، فیلم 4K HDR"),
("Canon","PowerShot G7 X Mark III","camera",38900000,11,10,4.6,"مشکی","مناسب ولاگ، لنز روشن"),
# accessory 8
("Anker","PowerCore 20000 PD","accessory",2900000,25,64,4.6,"مشکی","شارژ سریع 22.5 وات، دو خروجی"),
("Apple","MagSafe Charger 25W","accessory",3400000,14,41,4.7,"سفید","شارژ مغناطیسی سریع آیفون"),
("Samsung","45W Travel Adapter","accessory",1900000,28,73,4.5,"مشکی","شارژ فوق‌سریع، کابل USB-C"),
("Logitech","MX Master 3S","accessory",6900000,17,26,4.8,"طوسی","ماوس ارگونومیک، کلیک بی‌صدا"),
("Baseus","GaN 65W Charger","accessory",1700000,30,82,4.5,"مشکی","سه پورت، فناوری GaN"),
("SanDisk","Extreme Pro 1TB SSD","accessory",8900000,19,24,4.8,"مشکی","سرعت 2000MB/s، مقاومت IP65"),
("UGREEN","USB-C Hub 7-in-1","accessory",2600000,22,39,4.5,"طوسی","HDMI 4K، کارت‌خوان و USB"),
("Spigen","MagSafe Wallet","accessory",1400000,26,57,4.4,"مشکی","جای سه کارت، اتصال مغناطیسی"),
]

COLORS = {
 "mobile":["مشکی","سفید","آبی","تیتانیوم"], "laptop":["طوسی","مشکی","نقره‌ای"],
 "audio":["مشکی","سفید","آبی"], "watch":["مشکی","نقره‌ای","سبز"],
 "gaming":["سفید","مشکی"], "camera":["مشکی","نقره‌ای"], "accessory":["مشکی","سفید","طوسی"],
}
WARRANTY = ["گارانتی ۱۸ ماهه شرکتی","گارانتی ۱۲ ماهه معتبر","گارانتی اصالت و سلامت فیزیکی"]
SELLERS = ["A-Shop","تک‌لند","دیجیتال‌پلاس","موبایل‌سنتر"]

def slugify(s):
    s=s.lower().replace("+"," plus ").replace("&"," and ")
    return re.sub(r"[^a-z0-9]+","-",s).strip("-")

products=[]
for i,(brand,model,cat,price,discount,stock,rating,variant,spec) in enumerate(RAW,1):
    # a few deliberately unavailable / low stock
    if i in (8,27,49,63): stock=0
    old=round(price/(1-discount/100)/10000)*10000 if discount else price
    slug=slugify(f"{brand} {model}")
    catname=CAT[cat][1]
    products.append({
      "id":slug,"sku":f"AS-{i:04d}","name":f"{brand} {model}","brand":brand,"brandId":slugify(brand),
      "category":cat,"categoryName":catname,"price":price,"oldPrice":old,"discount":discount,
      "rating":rating,"reviewsCount":18+((i*37)%420),"stock":stock,"sold":40+((i*53)%900),
      "warranty":WARRANTY[i%len(WARRANTY)],"seller":SELLERS[i%len(SELLERS)],
      "colors":COLORS[cat],"variants":[variant]+(["نسخه ویژه"] if cat in ("mobile","laptop","gaming") else []),
      "features":[spec,"ضمانت اصالت کالا","ارسال سریع و بسته‌بندی ایمن","۷ روز مهلت بازگشت در صورت عدم استفاده"],
      "specs":{"برند":brand,"مدل":model,"دسته‌بندی":catname,"نسخه":variant,"ویژگی شاخص":spec,"گارانتی":WARRANTY[i%len(WARRANTY)],"کشور مبدأ برند":"بین‌المللی"},
      "description":f"{brand} {model} انتخابی مطمئن در دسته {catname} است. {spec}. این محصول با گارانتی معتبر، ضمانت اصالت و امکان پرداخت هنگام تحویل در A-Shop عرضه می‌شود.",
      "tags":[brand.lower(),model.lower(),catname],"amazing":discount>=14 and stock>0,
      "hue":(CAT[cat][3]+i*13)%360,"visual":CAT[cat][2],"isActive":True,
    })

assert len(products)==72, len(products)
assert len({p['id'] for p in products})==72

categories=[{"id":c[0],"name":c[1],"visual":c[2],"hue":c[3]} for c in CATEGORIES]
brands=sorted({p['brand'] for p in products})
brand_rows=[{"id":slugify(b),"name":b} for b in brands]
coupons=[
 {"code":"ASHOP10","title":"۱۰٪ تخفیف اولین خرید","percent":10,"maxDiscount":1500000,"minTotal":3000000,"isActive":True},
 {"code":"WELCOME5","title":"۵٪ تخفیف خوش‌آمد","percent":5,"maxDiscount":700000,"minTotal":1000000,"isActive":True},
 {"code":"STUDENT15","title":"۱۵٪ تخفیف دانشجویی","percent":15,"maxDiscount":2000000,"minTotal":5000000,"isActive":True},
]
review_names=["سارا محمدی","امیررضا کریمی","نگار احمدی","محمد حسینی","زهرا رضایی","علی مرادی","مریم صادقی","رضا نجفی"]
review_texts=[
 ("خرید مطمئن و باکیفیت","کیفیت ساخت و عملکردش دقیقاً همان چیزی بود که انتظار داشتم. بسته‌بندی هم تمیز و امن بود."),
 ("ارزش خرید بالایی دارد","با توجه به قیمت و امکانات، انتخاب خیلی خوبی است. ارسال سریع‌تر از چیزی بود که فکر می‌کردم."),
 ("پیشنهادش می‌کنم","چند هفته است استفاده می‌کنم و تا امروز هیچ مشکلی ندیده‌ام. گارانتی و اصالت کالا خیالم را راحت کرد."),
]
reviews=[]
for i,p in enumerate(products):
    for j in range(2):
        t,b=review_texts[(i+j)%len(review_texts)]
        reviews.append({"productId":p['id'],"displayName":review_names[(i+j)%len(review_names)],
          "rating":5 if (i+j)%3 else 4,"title":t,"body":b,"verified":True,"helpful":3+((i*7+j*11)%48)})

data={"categories":categories,"brands":brand_rows,"products":products,"coupons":coupons,"reviews":reviews}
(ROOT/"js/data.js").write_text(
"/* Generated by scripts/generate_catalog.py — do not edit by hand. */\nwindow.ASHOP_DATA = "+
json.dumps(data,ensure_ascii=False,indent=1)+";\n",encoding="utf-8")

def q(v):
    if v is None: return "null"
    if isinstance(v,bool): return "true" if v else "false"
    if isinstance(v,(int,float)): return str(v)
    if isinstance(v,(list,dict)): return "'"+json.dumps(v,ensure_ascii=False).replace("'","''")+"'::jsonb"
    return "'"+str(v).replace("'","''")+"'"

lines=["-- Generated by scripts/generate_catalog.py — run after backend/schema.sql",
"-- Idempotent seed for A-Shop (72 products).","begin;"]
for c in categories:
    lines.append(f"insert into public.categories(id,name,visual,hue) values({q(c['id'])},{q(c['name'])},{q(c['visual'])},{c['hue']}) on conflict(id) do update set name=excluded.name,visual=excluded.visual,hue=excluded.hue;")
for b in brand_rows:
    lines.append(f"insert into public.brands(id,name) values({q(b['id'])},{q(b['name'])}) on conflict(id) do update set name=excluded.name;")
for p in products:
    vals=[p['id'],p['sku'],p['name'],p['brandId'],p['category'],p['price'],p['oldPrice'],p['discount'],p['rating'],p['reviewsCount'],p['stock'],p['sold'],p['warranty'],p['seller'],p['colors'],p['variants'],p['features'],p['specs'],p['description'],p['tags'],p['amazing'],p['hue'],p['visual'],True]
    lines.append("insert into public.products(id,sku,name,brand_id,category_id,price,old_price,discount,rating,reviews_count,stock,sold,warranty,seller,colors,variants,features,specs,description,tags,is_amazing,hue,visual,is_active) values("+
      ",".join(q(v) for v in vals)+") on conflict(id) do update set sku=excluded.sku,name=excluded.name,brand_id=excluded.brand_id,category_id=excluded.category_id,price=excluded.price,old_price=excluded.old_price,discount=excluded.discount,rating=excluded.rating,reviews_count=excluded.reviews_count,sold=excluded.sold,warranty=excluded.warranty,seller=excluded.seller,colors=excluded.colors,variants=excluded.variants,features=excluded.features,specs=excluded.specs,description=excluded.description,tags=excluded.tags,is_amazing=excluded.is_amazing,hue=excluded.hue,visual=excluded.visual,is_active=excluded.is_active;")
    # note: stock intentionally not overwritten on re-seed, to preserve live inventory
for r in reviews:
    lines.append("insert into public.reviews(product_id,display_name,rating,title,body,verified,helpful) select "+
      ",".join(q(r[k]) for k in ("productId","displayName","rating","title","body","verified","helpful"))+
      f" where not exists(select 1 from public.reviews where product_id={q(r['productId'])} and display_name={q(r['displayName'])} and title={q(r['title'])});")
for c in coupons:
    lines.append(f"insert into public.coupons(code,title,percent,max_discount,min_total,is_active) values({q(c['code'])},{q(c['title'])},{c['percent']},{c['maxDiscount']},{c['minTotal']},true) on conflict(code) do update set title=excluded.title,percent=excluded.percent,max_discount=excluded.max_discount,min_total=excluded.min_total,is_active=excluded.is_active;")
for i,(title,subtitle,link) in enumerate([
 ("جشنواره کالای دیجیتال","تا ۳۰٪ تخفیف روی منتخب محصولات","#/catalog?discount=1"),
 ("موبایل‌های پرچم‌دار","جدیدترین گوشی‌های بازار با گارانتی معتبر","#/catalog?cat=mobile"),
 ("گیمینگ حرفه‌ای","کنسول و تجهیزات بازی با ارسال سریع","#/catalog?cat=gaming")],1):
    lines.append(f"insert into public.banners(id,title,subtitle,link,sort_order,is_active) values({i},{q(title)},{q(subtitle)},{q(link)},{i},true) on conflict(id) do update set title=excluded.title,subtitle=excluded.subtitle,link=excluded.link,sort_order=excluded.sort_order,is_active=excluded.is_active;")
lines.append("commit;")
(ROOT/"backend/seed.sql").write_text("\n".join(lines)+"\n",encoding="utf-8")
print(f"products={len(products)} brands={len(brands)} reviews={len(reviews)} categories={len(categories)}")
