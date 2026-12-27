# real street-level businesses (Overture places) -> site/data/shops.json: [name, kind, x, z] in metres
import re,json,collections,numpy as np
from common import *
# 0 clothes 1 tapas bar 2 restaurant 3 souvenirs 4 cafe, ices, cakes 5 food 6 pharmacy, beauty 7 books, home, gifts 8 jewels, optics, phones 9 office 10 hotel 11 shoes, bags
OUT=re.compile(r'b2b|marketing|notary|publi|contractor|delivery|wholesal|dentistry|surg|school|production|holiday_rental|vacation|law|dealer|equipment|luggage_storage|manufactur|company|coaching|machine|assembly|packing|supplier|photo_booth|truck|adult_store|auto_parts|bankrupt|building_supply|trophy|courier|music_venue')
K=[(10,r'bed_and_break|hotel(?!_bar)|hostel'),(4,r'bubble_tea|smoothie'),(2,r'salad|and_grill'),(0,r'sportswear'),(3,r'souvenir|gift_shop|flowers_and_gifts|craft'),(1,r'(^|_)(bar|pub|tapas|brewery|lounge|dance_club|winery|gastropub)($|_)(?!and_grill)|beer|nightlife|liquor'),
 (4,r'coffee|cafe|ice_cream|bakery|dessert|gelato|yogurt|cupcake|cake|donut|juice|tea_room|candy|chocolat|breakfast'),
 (2,r'restaurant|bistro|diner|eatery|steak|pizz|burger|sandwich|sushi|food_court|barbecue|seafood_rest|fast_food'),
 (5,r'grocery|butcher|produce|fishmonger|deli|food_and_bev|cheese|supermarket|convenience|health_food|specialty_food|seafood_market|market|vitamin'),
 (11,r'shoe|handbag|luggage|leather'),(0,r'clothing|fashion|bridal|lingerie|uniform|linen|boutique|accessor|sporting'),
 (6,r'pharmac|beauty|hair|nail|cosmetic|perfum|skin|barber|tattoo|personal_care|makeup|esthetic|tanning'),
 (8,r'jewel|eyewear|watch|sunglass|electronic|mobile|computer|optic|hearing|telecom|appliance'),
 (7,r'book|home_goods|furniture|toy|art_gallery|music|hobby|stationery|decor|kitchen|bedding|mattress|lighting|antique|second_hand|hardware|pet_store|florist|tobacco|vape|shopping|store|shop'),
 (9,r'bank|real_estate|travel|insurance|credit_union|lottery|laundry|printing|shipping|dental|driving|rental|tour'),(10,r'hotel|hostel|lodging|inn$')]
BAD=re.compile(r'er[óo]tic|sex shop|^(plaza|calle|avenida|paseo)\b|^(bar|restaurante|hotel|muelle|mercado|centro|tienda|cafetería|peluquería)$|abogad|s\.?l\.?u?\.?$|asesor|notar|aparcamiento|parking|apartament|clínica dental|psicol|playa|ayuntamiento|consulado|asociaci|online|\.com|\.es$|móvil .* a domicilio',re.I)
out=[];seen={}
for r in rows('place'):
    n=r['n'];t=(r.get('taxonomy') or {}).get('primary') or '';x,z=r['g'].x,r['g'].y
    if not n or OUT.search(t) or 'closed' in (r.get('operating_status') or '') or (r['confidence'] or 0)<.6 or not(X0<x<X1 and Z0<z<Z1):continue
    k=next((k for k,p in K if re.search(p,t)),None)
    for kk,p in ((7,r'florist|flor zen|bellas artes|librer|papeler|abalorio|scrap|lanas'),(12,r'carnicer'),(5,r'supermercado|fruter[ií]a|ultramarinos'),(8,r'joyer|joyas|reloj|[óo]ptica'),(6,r'farmacia|perfumer|peluquer'),(3,r'souvenir|recuerdo|regalos|artesan[ií]a')):
        if k is not None and re.search(p,n,re.I):k=kk
    if k is None or BAD.search(n):continue
    n=re.split(r'\s+[-|·–(@,/]\s*|\s*[(|]| en Málaga\b',re.sub(r'[\U00010000-\U0010ffff☀-➿️™®]','',n).strip())[0].strip()
    n=re.sub(r'\s+(Málaga|Malaga)( Centro)?$','',n,flags=re.I)
    n=re.sub(r',?\s+(s\.?\s?l\.?\s?u?|s\.?\s?c\.?\s?[pva]?|s\.?\s?a|c\.?\s?b)\.?$','',n,flags=re.I).strip()
    if not 2<len(n)<30 or not re.search(r'[A-Za-zÀ-ÿ]',n) or re.search(r'[^\x20-\x7eÀ-ɏ’‘´·€&º]',n):continue
    key=re.sub(r'\W','',n.lower());q=seen.get(key)
    if q and any(math.hypot(x-a,z-b)<60 for a,b in q):continue
    seen.setdefault(key,[]).append((x,z));out.append((k>8,-r['confidence'],n,k,round(x,1),round(z,1)))
# offices and hotels last, so that shops and bars get the shop fronts first
# the butcher at 20 calle Cristo de la Epidemia is listed by its street name only
for o in out:
    if o[2]=='Cristo de la Epidemia':o[2:4]='Carnicería Cristo de la Epidemia',12
out.sort();json.dump([o[2:] for o in out],open(f'{D}/../site/data/shops.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out),sorted(collections.Counter(o[3] for o in out).items()));print([o[2] for o in out if math.hypot(o[4]+430,o[5]+250)<120][:150])
