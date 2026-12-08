#!/usr/bin/env bash
# Gera img/ a partir de figma-src/ (fora do git).
#
# Logo: o SVG original tem um retângulo de fundo (#050a14). Aqui ele sai, e
# nascem duas versões: logo.svg (completo, rodapé) e logo-monograma.svg
# (prédios + DF, header e favicon). Os grupos originais ficam intactos.
#
# Fotos: PROVISÓRIAS. Vêm da referência de design (figma-src/juice/N.jpg,
# numeradas como na referência) e dos recortes do mockup (depoimentos). Quando
# chegarem as fotos reais, troque a origem aqui, rode de novo e suba o sufixo
# da versão no HTML (IMG-07).
#
# Requer: ffmpeg, cwebp, sips (macOS), python3. Uso: tools/build-images.sh
set -euo pipefail

cd "$(dirname "$0")/.."
SRC=figma-src
OUT=img
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT"

# ---------- Logo ----------
python3 -I - "$SRC/logo-original.svg" "$OUT" <<'PY'
import re, sys
src, out = sys.argv[1], sys.argv[2]
svg = open(src, encoding="utf-8").read()
svg = re.sub(r"<title>.*?</title>|<desc>.*?</desc>", "", svg, flags=re.S)
svg = re.sub(r'\s*<rect id="background"[^>]*/>', "", svg)
assert 'id="background"' not in svg
full = re.sub(r'width="\d+" height="\d+" viewBox="[^"]+"', 'width="338" height="348" viewBox="6 2 338 348"', svg, count=1)
open(f"{out}/logo.svg", "w", encoding="utf-8").write(re.sub(r">\s+<", "><", full).strip() + "\n")
mono = re.sub(r'\s*<g id="construcoes".*?</g>', "", full, flags=re.S)
mono = mono.replace('width="338" height="348" viewBox="6 2 338 348"', 'width="273" height="288" viewBox="34 2 273 288"')
assert 'id="construcoes"' not in mono
open(f"{out}/logo-monograma.svg", "w", encoding="utf-8").write(re.sub(r">\s+<", "><", mono).strip() + "\n")
PY
cp "$OUT/logo-monograma.svg" favicon.svg

# ---------- Fotos ----------
# encode <origem> <saída> <largura> [qualidade-webp] [qualidade-avif]
# Redimensiona pela largura (nunca amplia) e deixa os lados pares para o AVIF.
encode() {
  local png="$TMP/$2.png"
  ffmpeg -loglevel error -y -i "$SRC/$1" -vf "scale='min($3,iw)':-2:flags=lanczos,crop=trunc(iw/2)*2:trunc(ih/2)*2" "$png"
  cwebp -quiet -q "${4:-82}" -m 6 -sharp_yuv "$png" -o "$OUT/$2.webp"
  sips -s format avif -s formatOptions "${5:-62}" "$png" --out "$OUT/$2.avif" >/dev/null
  echo "$2  $(sips -g pixelWidth -g pixelHeight "$png" | awk '/pixel/{printf "%s ", $2}')"
}

J=juice
encode $J/1.jpg  hero-v2       1536
encode $J/1.jpg  hero-v2-768   768
encode $J/2.jpg  sobre-v2      1280
encode $J/13.jpg servico-casa-pronta-v1    640 70 50
encode $J/3.jpg  servico-construcao-v1     640 70 50
encode $J/14.jpg servico-financiamento-v1  640 70 50
encode $J/4.jpg  servico-projeto-3d-v1     640 70 50
encode $J/7.jpg  projeto-alphaville-v2     800
encode $J/8.jpg  projeto-bela-vista-v2     800
encode $J/9.jpg  projeto-jardim-europa-v2  800
encode $J/10.jpg projeto-solar-v2          800
encode $J/12.jpg cta-interior-v2           1536
encode av1.png   depoimento-juliana-v1     132 86 70
encode av2.png   depoimento-marcos-v1      132 86 70
encode av3.png   depoimento-karina-v1      132 86 70

# Fundo atrás da moldura: o desfoque e o escurecimento já saem prontos na imagem,
# então a tela não paga filtro nenhum em tempo real (PRF).
ffmpeg -loglevel error -y -i "$SRC/$J/0.jpg" -vf "scale=48:-2,gblur=sigma=1.5,scale=960:-2:flags=bicubic,gblur=sigma=10,eq=saturation=0.75,colorchannelmixer=rr=0.32:gg=0.32:bb=0.32" "$TMP/fundo.png"
cwebp -quiet -q 60 -m 6 "$TMP/fundo.png" -o "$OUT/fundo-v1.webp"
sips -s format avif -s formatOptions 40 "$TMP/fundo.png" --out "$OUT/fundo-v1.avif" >/dev/null
echo "fundo-v1"
ls -la "$OUT"
