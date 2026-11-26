# Generates SAMPLE seed data (placeholder prices) -> supabase/seed.sql and site/data/sample.json
import json, uuid, os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cats=[
 ("streaming","البث والأفلام","Streaming","play","#e50914"),
 ("music","الموسيقى","Music","music","#1db954"),
 ("gaming","الألعاب","Gaming","game","#0070d1"),
 ("ai","الذكاء الاصطناعي","AI","spark","#10a37f"),
 ("design","التصميم","Design","brush","#7d2ae8"),
 ("social","التواصل","Social","chat","#f7c600"),
 ("productivity","الإنتاجية","Productivity","doc","#d83b01"),
 ("security","الأمان و VPN","Security & VPN","shield","#4687ff"),
 ("tv","التلفزيون والرياضة","TV & Sports","tv","#5b2d90"),
]
M=lambda m: (f"{m} {'شهر' if m in (1,) else 'أشهر' if m<11 else 'شهراً'}" if m!=12 else "سنة", f"{m} month{'s' if m>1 else ''}" if m!=12 else "1 year")
def mp(m):
  ar={1:"شهر",3:"3 أشهر",6:"6 أشهر",12:"سنة"}[m]; en={1:"1 month",3:"3 months",6:"6 months",12:"1 year"}[m]; return ar,en
# slug, cat, name_ar, name_en, tagline_ar, tagline_en, icon, c1, c2, featured, plans[(months|label, price, compare)]
P=[
 ("netflix","streaming","نتفليكس","Netflix","أفلام ومسلسلات بلا حدود.","Unlimited films and series.","play","#141414","#e50914",True,[(1,45,None),(3,129,135),(12,489,540)]),
 ("shahid-vip","streaming","شاهد VIP","Shahid VIP","الدراما العربية أولاً.","Arabic drama, first.","play","#0b1f2a","#18c4a7",True,[(1,25,None),(3,69,75),(12,249,300)]),
 ("disney-plus","streaming","ديزني بلس","Disney+","عالم ديزني ومارفل وبيكسار.","Disney, Marvel, Pixar.","play","#0b1957","#2a6fdb",False,[(1,35,None),(12,349,420)]),
 ("crunchyroll","streaming","كرانشي رول","Crunchyroll","أكبر مكتبة أنمي.","The biggest anime library.","play","#2b1200","#f47521",False,[(1,25,None),(12,229,300)]),
 ("youtube-premium","streaming","يوتيوب بريميوم","YouTube Premium","بدون إعلانات، تشغيل بالخلفية.","No ads. Background play.","play","#1a0000","#ff0033",True,[(1,29,None),(12,299,348)]),
 ("spotify","music","سبوتيفاي بريميوم","Spotify Premium","موسيقاك بلا إعلانات.","Your music, ad‑free.","music","#0a0a0a","#1db954",True,[(1,25,None),(3,69,75),(12,249,300)]),
 ("anghami-plus","music","أنغامي بلس","Anghami Plus","الموسيقى العربية والعالمية.","Arabic & global music.","music","#16002e","#a020f0",False,[(1,20,None),(12,199,240)]),
 ("playstation-plus","gaming","بلايستيشن بلس","PlayStation Plus","العب أونلاين وألعاب شهرية.","Online play and monthly games.","game","#00134d","#0070d1",True,[(1,39,None),(3,99,117),(12,299,468)]),
 ("xbox-game-pass","gaming","إكس بوكس جيم باس","Xbox Game Pass","مئات الألعاب باشتراك واحد.","Hundreds of games, one plan.","game","#062b06","#107c10",False,[(1,49,None),(3,139,147)]),
 ("steam-wallet","gaming","رصيد ستيم","Steam Wallet","بطاقة رصيد لمتجر ستيم.","Credit for the Steam store.","game","#0b1a2b","#66c0f4",False,[("50 درهم","AED 50 card",55,None),("100 درهم","AED 100 card",108,None)]),
 ("chatgpt-plus","ai","ChatGPT Plus","ChatGPT Plus","أقوى نماذج الذكاء الاصطناعي.","The most capable AI models.","spark","#06231c","#10a37f",True,[(1,85,None),(3,245,255)]),
 ("google-ai-pro","ai","Google AI Pro","Google AI Pro","Gemini مع مساحة تخزين إضافية.","Gemini plus extra storage.","spark","#0b1a3a","#4285f4",False,[(1,85,None)]),
 ("canva-pro","design","كانفا برو","Canva Pro","صمم أي شي باحتراف.","Design anything, pro.","brush","#0f2a4a","#7d2ae8",True,[(1,45,None),(12,399,540)]),
 ("adobe-cc","design","أدوبي كرييتف كلاود","Adobe Creative Cloud","فوتوشوب وإليستريتر وأكثر.","Photoshop, Illustrator and more.","brush","#2a0000","#fa0f00",False,[(1,229,None),(12,2399,2748)]),
 ("snapchat-plus","social","سناب شات بلس","Snapchat+","مزايا حصرية لسناب.","Exclusive Snapchat features.","chat","#3a3400","#fffc00",True,[(1,15,None),(12,139,180)]),
 ("telegram-premium","social","تيليجرام بريميوم","Telegram Premium","رفع أكبر ومزايا إضافية.","Bigger uploads, more features.","chat","#06263d","#229ed9",False,[(3,59,None),(12,199,None)]),
 ("microsoft-365","productivity","مايكروسوفت 365","Microsoft 365","وورد وإكسل وباوربوينت و1TB.","Word, Excel, PowerPoint + 1TB.","doc","#2a0e00","#d83b01",True,[(12,299,349)]),
 ("windows-11-pro","productivity","ويندوز 11 برو","Windows 11 Pro","ترخيص رسمي للجهاز.","A licence for your PC.","doc","#001a33","#0078d4",False,[("ترخيص دائم","Lifetime licence",199,None)]),
 ("nordvpn","security","NordVPN","NordVPN","تصفح آمن وخاص.","Safe, private browsing.","shield","#0a1633","#4687ff",False,[(1,49,None),(12,249,588)]),
 ("kaspersky","security","كاسبرسكي","Kaspersky","حماية أجهزتك من الفيروسات.","Protect your devices.","shield","#002b22","#00a88e",False,[(12,149,199)]),
 ("osn-plus","tv","OSN+","OSN+","مسلسلات HBO والإنتاجات الحصرية.","HBO series and exclusives.","tv","#14002a","#ff7a00",True,[(1,35,None),(12,349,420)]),
 ("bein-connect","tv","beIN CONNECT","beIN CONNECT","الرياضة المباشرة.","Live sports.","tv","#2a0a3a","#5b2d90",False,[(1,99,None),(12,899,1188)]),
]
DESC_AR="مثال لوصف المنتج — عدّله من لوحة التحكم. اكتب هنا ما يحصل عليه العميل بالضبط، وعدد الأجهزة، والمنطقة، وأي شروط من مزوّد الخدمة."
DESC_EN="Sample description — edit it in the admin panel. State exactly what the customer gets, device count, region, and any provider terms."
DEL_AR="بعد تأكيد الطلب والدفع، نرسل لك تفاصيل التفعيل (كود أو رابط تفعيل) عبر واتساب. مدة التسليم المعتادة: تُحدَّد من لوحة التحكم."
DEL_EN="After your order and payment are confirmed, we send activation details (code or activation link) via WhatsApp. Usual delivery time: set it in the admin panel."
q=lambda s: "NULL" if s is None else "'"+str(s).replace("'","''")+"'"
sql=["-- SAMPLE DATA: placeholder products and prices. Replace before selling.","delete from plans; delete from products; delete from categories;"]
data={"categories":[],"products":[]}
for i,(cid,ar,en,ic,col) in enumerate(cats):
  sql.append(f"insert into categories(id,name_ar,name_en,icon,color,sort) values({q(cid)},{q(ar)},{q(en)},{q(ic)},{q(col)},{i});")
  data["categories"].append(dict(id=cid,name_ar=ar,name_en=en,icon=ic,color=col,sort=i,active=True))
for i,(slug,cat,nar,nen,tar,ten,ic,c1,c2,feat,plans) in enumerate(P):
  pid=str(uuid.uuid5(uuid.NAMESPACE_URL,"subs/"+slug))
  sql.append(f"insert into products(id,slug,category_id,name_ar,name_en,tagline_ar,tagline_en,description_ar,description_en,delivery_ar,delivery_en,icon,color1,color2,featured,is_sample,sort) values({q(pid)},{q(slug)},{q(cat)},{q(nar)},{q(nen)},{q(tar)},{q(ten)},{q(DESC_AR)},{q(DESC_EN)},{q(DEL_AR)},{q(DEL_EN)},{q(ic)},{q(c1)},{q(c2)},{str(feat).lower()},true,{i});")
  prod=dict(id=pid,slug=slug,category_id=cat,name_ar=nar,name_en=nen,tagline_ar=tar,tagline_en=ten,description_ar=DESC_AR,description_en=DESC_EN,delivery_ar=DEL_AR,delivery_en=DEL_EN,icon=ic,color1=c1,color2=c2,featured=feat,is_sample=True,active=True,sort=i,image_url=None,plans=[])
  for j,pl in enumerate(plans):
    if isinstance(pl[0],int): la,le=mp(pl[0]); months=pl[0]; price,cmp=pl[1],pl[2]
    else: la,le,price,cmp=pl; months=None
    plid=str(uuid.uuid5(uuid.NAMESPACE_URL,f"subs/{slug}/{j}"))
    sql.append(f"insert into plans(id,product_id,label_ar,label_en,months,price,compare_price,sort) values({q(plid)},{q(pid)},{q(la)},{q(le)},{'NULL' if months is None else months},{price},{'NULL' if cmp is None else cmp},{j});")
    prod["plans"].append(dict(id=plid,label_ar=la,label_en=le,months=months,price=price,compare_price=cmp,stock=None,active=True,sort=j))
  data["products"].append(prod)
open(f"{ROOT}/supabase/seed.sql","w").write("\n".join(sql)+"\n")
os.makedirs(f"{ROOT}/site/data",exist_ok=True)
json.dump(data,open(f"{ROOT}/site/data/sample.json","w"),ensure_ascii=False,indent=1)
print(len(P),"products")
