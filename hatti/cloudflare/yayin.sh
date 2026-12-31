#!/bin/bash
# Sitenin hazır paketini (artifact.tar) Cloudflare'a koyar: haritalar R2'ye, geri kalanı Worker'ın dosyalarına.
# GitHub işi "cloudflare" çalıştırır (deniz.yml). Anahtarlar ortamdan gelir: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID.
set -euo pipefail
W="npx --yes wrangler@4.177.0"; YER=https://yeni.barbossa.com.tr; KOVA=barbossa-deniz; BURA=$(cd "$(dirname "$0")" && pwd)
rm -rf _site _cf; mkdir -p _site _cf; tar -xf artifact.tar -C _site
rsync -a --exclude '*.pmtiles' _site/ _cf/; cp "$BURA/_headers" "$BURA/_redirects" _cf/
echo "dosya: $(find _cf -type f | wc -l) · en büyük: $(find _cf -type f -printf '%s %P\n' | sort -rn | head -1)"
# önce haritalar (yeni site eski haritayı aramasın). Değişmeyen harita yeniden yüklenmez: R2'nin ETag'i dosyanın md5'i
for f in $(cd _site && ls deniz/v1/harita/*.pmtiles); do
  y=$(md5sum "_site/$f" | cut -d' ' -f1); e=$(curl -sI --max-time 30 "$YER/$f" | tr -d '\r"' | awk 'tolower($1)=="etag:"{sub(/^W\//,"",$2); print $2}' || true)
  if [ "$y" = "$e" ]; then echo "aynı: $f"; else $W r2 object put "$KOVA/$f" --file "_site/$f" --remote; fi
done
$W deploy -c "$BURA/wrangler.jsonc"
# yayındaki sürüm paketteki mi (yayılması birkaç saniye sürebilir)
s=$(grep -o 'data-surum="[^"]*"' _site/index.html | head -1); for i in 1 2 3 4 5 6; do c=$(curl -s --max-time 30 "$YER/?d=$RANDOM" | grep -o 'data-surum="[^"]*"' | head -1 || true); [ "$s" = "$c" ] && break; sleep 5; done
echo "paket $s · $YER $c"; [ "$s" = "$c" ]
