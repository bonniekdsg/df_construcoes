#!/usr/bin/env bash
# Imagens da obra e do hero em camadas (geradas pelo Nano Banana 3, ver
# tools/gen-image.mjs e figma-src/obra/prompts/). PROVISÓRIAS: não são obras da DF.
# Sobe o sufixo -vN quando a arte mudar (IMG-07: celular guarda a versão antiga).
# Requer: ffmpeg, cwebp, sips (macOS). Uso: tools/build-obra.sh
set -euo pipefail
cd "$(dirname "$0")/.."
SRC=figma-src/obra
OUT=img
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

# encode <origem> <saída> <largura> <q-webp> [crf-avif]
# Sem crf: só WebP (camadas com alfa; o SVT-AV1 não grava alfa e o AVIF do sips
# ignora a qualidade pedida). Com crf: WebP + AVIF 10 bits pelo SVT-AV1.
encode() {
  local png="$TMP/$2.png"
  ffmpeg -loglevel error -y -i "$SRC/$1" -vf "scale='min($3,iw)':-2:flags=lanczos,format=rgba" "$png"
  cwebp -quiet -q "$4" -alpha_q 90 -m 6 -sharp_yuv "$png" -o "$OUT/$2.webp"
  local line="webp $(( $(stat -f%z "$OUT/$2.webp") / 1024 ))K"
  if [[ -n "${5:-}" ]]; then
    ffmpeg -loglevel error -y -i "$png" -vf "crop=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libsvtav1 -crf "$5" -preset 4 \
      -svtav1-params "enable-tf=0:tune=0" -pix_fmt yuv420p10le -frames:v 1 -f avif "$OUT/$2.avif" 2>/dev/null
    line="$line  avif $(( $(stat -f%z "$OUT/$2.avif") / 1024 ))K"
  fi
  printf '%-34s %s\n' "$2" "$line"
}

# Hero: céu, árvores, casa, primeiro plano. Mesma tela 16:9, empilham alinhadas.
for i in 1 2 3 4; do
  n=$(sed -n "${i}p" <<< $'ceu\narvores\ncasa\nfrente')
  encode hero-camada-$i.png hero-$n-v1      2048 74
  encode hero-camada-$i.png hero-$n-v1-1200 1200 72
done

# A obra: o mesmo lote, câmera travada, do terreno à luz acesa.
for f in 00-terreno 01-gabarito 02-fundacao 03-estrutura 04-cobertura 05-acabamento 06-pronta-entardecer 07-noite; do
  encode $f.jpg obra-$f-v1      2048 72 38
  encode $f.jpg obra-$f-v1-1200 1200 72 36
done

encode 08-porta.jpg porta-noite-v1      2048 72 38
encode 08-porta.jpg porta-noite-v1-1000 1000 72 36
# Serviços: as quatro abas, o mesmo palco 4:3 (1400 para tela 2x, 800 para o celular).
for pair in "09-sala.jpg servico-pronta" "03-estrutura.jpg servico-terreno" \
            "10-financiamento.jpg servico-financiamento" "11-projeto-3d.jpg servico-projeto"; do
  set -- $pair
  encode "$1" "$2-v1"     1400 74 36
  encode "$1" "$2-v1-800"  800 72 34
done

# Projetos: três casas no mesmo mundo da página (preambulo-projetos.txt + p1 a p3), o projeto
# 3D (p4-projeto-3d.txt sozinho, render estilizado e não foto) e as
# versões noturnas das entregues (p-noite.txt, edição alinhada pixel a pixel com o dia).
SRC=figma-src/projetos
for pair in "p1-entregue-tarde.jpg projeto-alphaville-dia-v3" "p1-entregue-tarde-noite.jpg projeto-alphaville-noite-v3" \
            "p3-entregue-manha.jpg projeto-jardim-europa-dia-v3" "p3-entregue-manha-noite.jpg projeto-jardim-europa-noite-v3" \
            "p4-projeto-3d.jpg projeto-solar-v4"; do
  set -- $pair
  encode "$1" "$2"     1600 74 36
  encode "$1" "$2-800"  800 72 34
done
# A obra em pé ocupa no máximo ~520px de largura: 1100 basta para tela 2x.
encode p2-execucao.jpg projeto-bela-vista-v3      1100 70 38
encode p2-execucao.jpg projeto-bela-vista-v3-800   800 68 36
