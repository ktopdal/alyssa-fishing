# v0.60.07: yeni deniz verisinde önceki çalışmada olan bir bölge eksikse (ör. Copernicus hatası), o bölge önceki iyi veriden tamamlanır.
# Yayındaki veri hiçbir zaman eksik veriyle değişmez. Kullanım: python3 son_birlestir.py _new/deniz/v1 _last/deniz/v1
import json, os, shutil, sys
new, last = sys.argv[1], sys.argv[2]
pn, pl = os.path.join(new, 'index.json'), os.path.join(last, 'index.json')
if not (os.path.exists(pn) and os.path.exists(pl)):
    print('birleştirme yok: index eksik'); sys.exit(0)
N = json.load(open(pn, encoding='utf-8')); L = json.load(open(pl, encoding='utf-8'))
var = {r['id'] for r in N.get('regions', [])}
eksik = [r for r in L.get('regions', []) if r['id'] not in var]
if not eksik:
    print('eksik bölge yok'); sys.exit(0)
for r in eksik:      # bölgenin kendi döşemeleri (tahmin vb.)
    s = os.path.join(last, r['id'])
    if os.path.isdir(s):
        shutil.copytree(s, os.path.join(new, r['id']), dirs_exist_ok=True)
for d in ('bf', 'dc', 'dp'):      # konuma bağlı derinlik döşemeleri: yeni olan önceliklidir, eksik olan eskisinden gelir
    s = os.path.join(last, d)
    if not os.path.isdir(s):
        continue
    t = os.path.join(new, d); os.makedirs(t, exist_ok=True)
    for f in os.listdir(s):
        if not os.path.exists(os.path.join(t, f)):
            shutil.copy2(os.path.join(s, f), os.path.join(t, f))
N['regions'].extend(eksik)
json.dump(N, open(pn, 'w', encoding='utf-8'), separators=(',', ':'))
print('::warning title=Deniz verisi::önceki veriden tamamlanan bölge: ' + ', '.join(r['id'] for r in eksik), flush=True)
