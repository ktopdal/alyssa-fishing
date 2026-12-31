// Dosyaların çoğu "assets"ten doğrudan gider (ücretsiz, bu koda uğramaz). Buraya yalnız üç şey gelir:
//  1) harita dosyaları (*.pmtiles): R2'den, parça parça (Range, 206). Cloudflare'in dosya sunucusu Range'i yok sayar.
//  2) Amerika'nın derinlik karoları (deniz/v1/bf/*_w*.bin): R2'den. 11 bin dosya; Worker başına 20.000 dosya sınırına sığmıyorlar.
//  3) eşleşmeyen adresler: yeni bir klasör adresi ya da olmayan dosya. ("/", "/satis/", "/sifre/" _redirects ile koda uğramadan döner; yeni klasör eklenirse oraya da yaz.)
const ORTAK = {'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': 'Content-Range, Content-Length, ETag, Accept-Ranges'};
function aralik(h) {                                   // yalnız tek aralık: bytes=a-b, bytes=a-, bytes=-n
  const m = /^bytes=(\d*)-(\d*)$/.exec((h || '').trim()); if (!m || (m[1] === '' && m[2] === '')) return null;
  if (m[1] === '') return {suffix: +m[2]};
  return m[2] === '' ? {offset: +m[1]} : {offset: +m[1], length: +m[2] - +m[1] + 1};
}
async function kova(req, env, ad) {
  if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: {...ORTAK, 'Access-Control-Allow-Methods': 'GET, HEAD', 'Access-Control-Allow-Headers': 'Range, If-Match, If-None-Match', 'Access-Control-Max-Age': '86400'}});
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('', {status: 405, headers: ORTAK});
  const r = aralik(req.headers.get('Range')), bas = b => ({...ORTAK, 'Content-Type': 'application/octet-stream', 'Accept-Ranges': 'bytes', 'ETag': b.httpEtag, 'Cache-Control': 'public, max-age=600'});
  const yok = () => new Response('', {status: 404, headers: ORTAK}), inm = (req.headers.get('If-None-Match') || '').split(',').map(x => x.trim().replace(/^W\//, ''));
  if (req.method === 'HEAD') { const b = await env.DENIZ.head(ad); return b ? new Response(null, {headers: {...bas(b), 'Content-Length': String(b.size)}}) : yok(); }
  if (r && (r.suffix === 0 || r.length <= 0)) return new Response('', {status: 416, headers: ORTAK});
  // istek başına tek R2 okuması. Aralık dosyanın dışındaysa R2 hata verir: 416
  let o = null; try { o = await env.DENIZ.get(ad, r ? {range: r} : {}); } catch (e) { const b = await env.DENIZ.head(ad); return b ? new Response('', {status: 416, headers: {...bas(b), 'Content-Range': 'bytes */' + b.size}}) : yok(); }
  if (!o) return yok();
  if (!r) { if (inm.includes(o.httpEtag)) { if (o.body) await o.body.cancel(); return new Response(null, {status: 304, headers: bas(o)}); } return new Response(o.body, {headers: {...bas(o), 'Content-Length': String(o.size)}}); }
  const x = o.range, i = x.suffix != null ? Math.max(0, o.size - x.suffix) : x.offset || 0, n = x.suffix != null ? o.size - i : x.length != null ? Math.min(x.length, o.size - i) : o.size - i;
  return new Response(o.body, {status: 206, headers: {...bas(o), 'Content-Range': 'bytes ' + i + '-' + (i + n - 1) + '/' + o.size, 'Content-Length': String(n)}});
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url), p = u.pathname;
    if (/^\/deniz\/v1\/(harita\/[^/]+\.pmtiles|bf\/[^/]+\.bin)$/.test(p)) return kova(req, env, p.slice(1));
    if (p.endsWith('/')) { u.pathname = p + 'index.html'; return env.ASSETS.fetch(new Request(u, req)); }
    if (!/\.[^/]+$/.test(p)) { u.pathname = p + '/index.html'; const r = await env.ASSETS.fetch(new Request(u, {method: 'HEAD'})); if (r.ok) { u.pathname = p + '/'; return Response.redirect(u.toString(), 301); } }
    return new Response('', {status: 404, headers: ORTAK});
  }
};
