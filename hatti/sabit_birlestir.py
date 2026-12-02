# 0.60.02: deniz haritası kulvarının sabit verisi (km ince kıyı, th tehlike, lm liman, harita PMTiles; 0.60.06: sinir; 0.60.29: sdb uydudan derinlik) siteye eklenir; index.json'a kayıtları birleştirilir.
import json, os, shutil, sys
site = sys.argv[1] if len(sys.argv) > 1 else '_site/deniz/v1'; S = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sabit', 'v1')
p = os.path.join(site, 'index.json')
if not os.path.exists(p): print('index yok; sabit veri eklenmedi'); sys.exit(0)
I = json.load(open(p, encoding='utf-8')); X = json.load(open(os.path.join(S, 'index.json'), encoding='utf-8')); xr = {r['id']: r for r in X['regions']}
for r in I.get('regions', []):
    x = xr.get(r.get('id'))
    if x:
        for k in ('km', 'th', 'lm'):
            if k in x: r[k] = x[k]
I['harita'] = X['harita']
if 'sinir' in X: I['sinir'] = X['sinir']      # 0.60.06: ayrıntılı Yunan karasuyu sınırı (rota motoru ve harita)
json.dump(I, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
for d in ('km', 'th', 'lm', 'harita', 'sinir', 'sdb'):      # 0.60.29: sdb = uydudan derinlik denemesi (Seferihisar)
    if os.path.isdir(os.path.join(S, d)): shutil.copytree(os.path.join(S, d), os.path.join(site, d), dirs_exist_ok=True)
print('sabit veri eklendi:', ', '.join(r['id'] for r in X['regions']))
