// Barbossa satış sayfası: fiyat tarihe göre, düğme satış açılınca (kökteki acilis.json). Ödeme uygulamanın içinde, hesapla yapılır.
(function () {
  var tl = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  fetch('../acilis.json?t=' + Math.floor(Date.now() / 3e5), {cache: 'no-store'}).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d) return;
    var f = null; (d.fiyat || []).forEach(function (x) { if (Date.now() >= Date.parse(x[0] + 'T00:00:00+03:00') || !f) f = x; });
    if (f) [['pro', 1], ['plus', 2]].forEach(function (k) { document.querySelectorAll('[data-fiyat="' + k[0] + '"]').forEach(function (e) { e.textContent = tl(f[k[1]]); }); });
    if (f) document.querySelectorAll('[data-yuk]').forEach(function (e) { e.textContent = tl(Math.round((f[2] - f[1]) * e.dataset.yuk / 12)); });      // 0.76.08: yükseltme bedeli (kalan ay)
    if (d.satis && d.satis.acik) document.querySelectorAll('[data-al]').forEach(function (e) { e.removeAttribute('aria-disabled'); e.href = '../?satin=' + e.dataset.al; e.textContent = e.dataset.al === 'plus' ? 'Pro Plus’ı Satın Al' : 'Pro’yu Satın Al'; });
  }).catch(function () {});
})();
