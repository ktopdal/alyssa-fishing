# 0.60.02: deniz haritası kulvarının sabit verisi (km ince kıyı, th tehlike, lm liman, harita PMTiles; 0.60.06: sinir; 0.60.29: sdb uydudan derinlik) siteye eklenir; index.json'a kayıtları birleştirilir.
# 0.60.39: ek/tehlike.json = OSM'de olmayan, kendi işaretlediğimiz tehlike ve çiftlikler (Kenny). th karolarına katılır (rota motoru, artı imleç, nokta kartı görür);
#   gereken karo yoksa açılır ve bölgenin th listesine yazılır, bölgenin th sürümüne ek sürümü eklenir (uygulama eski karoyu önbellekten vermesin). Harita ek dosyasını ayrıca çizer.
import json, math, os, shutil, sys

TS = 0.1


def anahtar(i, j):      # uygulamadaki dhAnahtar(la, lo, 0.1) ile aynı biçim
    f = lambda v, p, n: (n if v < 0 else p) + '%.2f' % abs(v)
    return f(i * TS, 'n', 's') + '_' + f(j * TS, 'e', 'w')


def ek_katil(site, I):
    p = os.path.join(site, 'ek', 'tehlike.json')
    if not os.path.exists(p): return []
    E = json.load(open(p, encoding='utf-8')); gen = E.get('gen', ''); dok = {}
    for tur in ('alan', 'pts', 'cizgi'):
        for f in E.get(tur, []):
            kos = [(f[1], f[0])] if tur == 'pts' else [(v[1], v[0]) for v in (f.get('halka') or f.get('yol') or [])]
            if not kos: continue
            i0, i1 = math.floor(min(k[0] for k in kos) / TS + 1e-9), math.floor(max(k[0] for k in kos) / TS + 1e-9)
            j0, j1 = math.floor(min(k[1] for k in kos) / TS + 1e-9), math.floor(max(k[1] for k in kos) / TS + 1e-9)
            g = f if tur == 'pts' else {k: v for k, v in f.items() if k != 'kaynak'}
            for i in range(i0, i1 + 1):
                for j in range(j0, j1 + 1): dok.setdefault((i, j), []).append((tur, g))
    th = os.path.join(site, 'th'); os.makedirs(th, exist_ok=True)
    # 0.71.10: 'kucult' = OSM tehlikesinin rota payı (m): yeri ve çevresinin derinliği ayrıntılı bilinen kayada genel 200 m yerine (pts[8]; rota motoru 77q okur)
    kc = E.get('kucult') or {}
    if kc:
        for ad in os.listdir(th):
            if not ad.endswith('.json'): continue
            q = os.path.join(th, ad); ham = open(q, encoding='utf-8').read()
            if not any(k in ham for k in kc): continue
            T = json.loads(ham); d = False
            for p in T.get('pts', []):
                if len(p) > 5 and p[5] in kc:
                    while len(p) < 9: p.append(None)
                    if p[8] != kc[p[5]]: p[8] = kc[p[5]]; d = True
            if d:
                json.dump(T, open(q, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
                for r in I.get('regions', []):
                    t = r.get('th')
                    if t and ad[:-5] in (t.get('tiles') or []) and '+ek' not in str(t.get('gen', '')): t['gen'] = str(t.get('gen', '')) + '+ek' + gen
    for (i, j), L in dok.items():
        k = anahtar(i, j); q = os.path.join(th, k + '.json')
        T = json.load(open(q, encoding='utf-8')) if os.path.exists(q) else {'v': 1, 'gen': gen, 'kutu': [round(j * TS, 2), round(i * TS, 2), round((j + 1) * TS, 2), round((i + 1) * TS, 2)], 'pts': [], 'alan': [], 'cizgi': []}
        var = {(x[5] if isinstance(x, list) else x.get('kimlik')) for t in ('pts', 'alan', 'cizgi') for x in T.get(t, [])}
        for tur, g in L:
            kim = g[5] if tur == 'pts' else g.get('kimlik')
            if kim in var: continue
            T.setdefault(tur, []).append(g); var.add(kim)
        json.dump(T, open(q, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        for r in I.get('regions', []):
            b, t = r.get('bbox'), r.get('th')
            if not b or not t or not (b[0] <= (j + 0.5) * TS <= b[2] and b[1] <= (i + 0.5) * TS <= b[3]): continue
            if k not in t.setdefault('tiles', []): t['tiles'].append(k)
            if '+ek' not in str(t.get('gen', '')): t['gen'] = str(t.get('gen', '')) + '+ek' + gen
    return sorted(anahtar(i, j) for i, j in dok)


if __name__ == '__main__':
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
    for d in ('km', 'th', 'lm', 'harita', 'sinir', 'sdb', 'ek'):      # 0.60.29: sdb = uydudan derinlik denemesi (Seferihisar); 0.60.39: ek = kendi tehlike ve çiftliklerimiz
        if os.path.isdir(os.path.join(S, d)): shutil.copytree(os.path.join(S, d), os.path.join(site, d), dirs_exist_ok=True)
    ek = ek_katil(site, I)
    json.dump(I, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('sabit veri eklendi:', ', '.join(r['id'] for r in X['regions']), '· ek karolar:', ', '.join(ek) or 'yok')
