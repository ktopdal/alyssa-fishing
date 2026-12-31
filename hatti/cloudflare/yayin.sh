#!/bin/bash
# Sitenin hazır paketini (artifact.tar) Cloudflare'a koyar. GitHub işi "cloudflare" çalıştırır (deniz.yml).
# Anahtarlar ortamdan gelir: CLOUDFLARE_API_TOKEN (izinleri: Workers Scripts Edit, Workers R2 Storage Edit), CLOUDFLARE_ACCOUNT_ID.
#   _r2 → R2 kovası: harita dosyaları (*.pmtiles, parça parça okunur) ve Amerika'nın derinlik karoları (deniz/v1/bf/*_w*, 11 bin dosya).
#   _cf → Worker'ın dosyaları: geri kalan her şey. Ücretsiz planda Worker başına en çok 20.000 dosya, dosya başına 25 MiB.
set -euo pipefail
W="npx --yes wrangler@4.177.0"; YER=https://yeni.barbossa.com.tr; KOVA=barbossa-deniz; BURA=$(cd "$(dirname "$0")" && pwd)
rm -rf _cf _r2; mkdir -p _cf _r2/deniz/v1/harita _r2/deniz/v1/bf; tar -xf artifact.tar -C _cf; S=$(find _cf -type f | wc -l)
find _cf/deniz/v1/harita -name '*.pmtiles' -exec mv -t _r2/deniz/v1/harita {} +
find _cf/deniz/v1/bf -name '*_w*' -exec mv -t _r2/deniz/v1/bf {} +
A=$(find _cf -type f | wc -l); B=$(find _r2 -type f | wc -l); cp "$BURA/_headers" "$BURA/_redirects" _cf/
echo "paket $S dosya · Worker'a $A · R2'ye $B · Worker'daki en büyük: $(find _cf -type f -printf '%s %P\n' | sort -rn | sed -n 1p)"
[ "$A" -le 19800 ] || { echo "DUR: Worker'ın dosya sınırına (20.000) gelindi; bir klasör daha R2'ye taşınmalı (src/index.js ve bu betik)"; exit 1; }
# R2: aynı anahtarın S3 biçimi (kimlik = anahtarın kimliği, parola = değerinin sha256'sı; developers.cloudflare.com/r2/api/tokens)
kimlik(){ curl -s --max-time 30 -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" "https://api.cloudflare.com/client/v4/$1/tokens/verify" | jq -r '.result.id // empty'; }
K=$(kimlik "accounts/$CLOUDFLARE_ACCOUNT_ID"); [ -n "$K" ] || K=$(kimlik user); [ -n "$K" ] || { echo "DUR: anahtar doğrulanamadı"; exit 1; }
P=$(printf %s "$CLOUDFLARE_API_TOKEN" | sha256sum | cut -d' ' -f1); echo "::add-mask::$P"; echo "::add-mask::$K"
export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare RCLONE_CONFIG_R2_ACCESS_KEY_ID="$K" RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$P" RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true
export RCLONE_CONFIG_R2_ENDPOINT="${R2_ENDPOINT:-https://$CLOUDFLARE_ACCOUNT_ID.r2.cloudflarestorage.com}"
command -v rclone >/dev/null || { sudo apt-get update -qq && sudo apt-get install -y -qq rclone >/dev/null; }
# önce R2 (yeni site eski haritayı aramasın). İçeriği değişmeyen dosya yeniden yüklenmez (md5); kovadaki fazlalık silinmez
rclone copy _r2 "R2:$KOVA" --checksum --fast-list --transfers 64 --checkers 64 --s3-upload-cutoff 200M --retries 3 --stats-one-line --stats 20s --stats-log-level NOTICE
$W deploy -c "$BURA/wrangler.jsonc"
# yayındaki sürüm paketteki mi (yayılması birkaç saniye sürebilir)
s=$(grep -o 'data-surum="[^"]*"' _cf/index.html | sed -n 1p); c=""; for i in 1 2 3 4 5 6; do c=$(curl -s --max-time 30 "$YER/?d=$RANDOM" | grep -o 'data-surum="[^"]*"' | sed -n 1p || true); [ "$s" = "$c" ] && break; sleep 5; done
echo "paket $s · $YER $c"; [ "$s" = "$c" ]
