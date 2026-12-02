#!/usr/bin/env bash
# Gera img/ a partir de figma-src/ (fora do git).
#
# Logo: o SVG original tem um retângulo de fundo (#050a14). Aqui ele sai, e
# nascem duas versões: logo.svg (completo, rodapé) e logo-monograma.svg
# (prédios + DF, header e favicon). Os grupos originais ficam intactos.
#
# Fotos: PROVISÓRIAS. São recortes do mockup aprovado no Figma e têm baixa
# resolução (o hero tem 432px de largura). Quando chegarem as fotos reais,
# coloque-as em figma-src/ com o mesmo nome e rode de novo; troque o sufixo
# -v1 por -v2 no HTML (IMG-07).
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
# encode <origem> <saída> [qualidade-webp] [qualidade-avif]
# AVIF exige largura e altura pares.
encode() {
  local png="$TMP/$2.png"
  ffmpeg -loglevel error -y -i "$SRC/$1.png" -vf "crop=trunc(iw/2)*2:trunc(ih/2)*2" "$png"
  cwebp -quiet -q "${3:-86}" -m 6 -sharp_yuv "$png" -o "$OUT/$2.webp"
  sips -s format avif -s formatOptions "${4:-70}" "$png" --out "$OUT/$2.avif" >/dev/null
  echo "$2  $(sips -g pixelWidth -g pixelHeight "$png" | awk '/pixel/{printf "%s ", $2}')"
}

encode hero  hero-v1
encode sobre sobre-v1
encode proj1 projeto-alphaville-v1
encode proj2 projeto-bela-vista-v1
encode proj3 projeto-jardim-europa-v1
encode proj4 projeto-solar-v1
encode av1   depoimento-juliana-v1
encode av2   depoimento-marcos-v1
encode av3   depoimento-karina-v1
encode cta   cta-interior-v1
ls -la "$OUT"
