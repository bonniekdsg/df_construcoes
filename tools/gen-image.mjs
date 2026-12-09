#!/usr/bin/env node
// Gera e edita as imagens do site pelo Nano Banana 3 (Gemini). Os originais vão para
// figma-src/obra/ (fora do git); tools/build-obra.sh faz os arquivos de entrega.
//
//   node tools/gen-image.mjs gen    <prompt.txt> <saida.jpg> [16:9|9:16|...]
//   node tools/gen-image.mjs edit   <prompt.txt> <saida.jpg> <ref.jpg> [ref2.jpg ...] [4:3]
//   node tools/gen-image.mjs layers <prompt.txt> <prefixo>   <origem.jpg> [16:9]
//
// Os prompts usados estão em tools/prompts/: a 06 é preambulo.txt + 06-pronta-entardecer.txt;
// as etapas, a porta e a sala são edições da 06 (câmera travada nas etapas); as camadas do
// hero saem da 06 com hero-camadas.txt. O prompt vem de arquivo para o preâmbulo de estilo
// ser reutilizado palavra por palavra. A chave sai do ambiente (GEMINI_API_KEY, Keychain
// via ~/.zshrc) e nunca é gravada em disco nem impressa.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, extname } from "node:path";

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) throw new Error("GEMINI_API_KEY ausente no ambiente.");
const MODEL = "gemini-nano-banana-3";
const BASE = "https://generativelanguage.googleapis.com/v1beta";

const [mode, promptFile, out, ...rest] = process.argv.slice(2);
if (!mode || !promptFile || !out) {
  console.error("uso: gen-image.mjs gen|edit|layers <prompt.txt> <saida> [...]");
  process.exit(2);
}
const prompt = (await readFile(promptFile, "utf8")).trim();
const mime = (p) => ({ ".png": "image/png", ".webp": "image/webp" })[extname(p).toLowerCase()] ?? "image/jpeg";
const inline = async (p) => ({ inlineData: { mimeType: mime(p), data: (await readFile(p)).toString("base64") } });

async function post(url, body, extra = {}) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": KEY, ...extra },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(600_000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${JSON.stringify(json).slice(0, 600)}`);
  return json;
}

await mkdir(dirname(out), { recursive: true });
const t0 = Date.now();

if (mode === "gen" || mode === "edit") {
  const parts = [{ text: prompt }];
  // Na edição, um último argumento no formato 4:3 escolhe a proporção da saída.
  const isRatio = (v) => /^\d+:\d+$/.test(v ?? "");
  const refs = mode === "edit" ? rest.filter((r) => !isRatio(r)) : [];
  for (const r of refs) parts.push(await inline(r));
  const aspect = mode === "gen" ? rest[0] ?? "16:9" : rest.find(isRatio) ?? null;
  const imageConfig = aspect ? { aspectRatio: aspect, imageSize: "2K" } : { imageSize: "2K" };
  const json = await post(`${BASE}/models/${MODEL}:generateContent`, {
    contents: [{ role: "user", parts }],
    generationConfig: { responseModalities: ["IMAGE"], thinkingConfig: { thinkingLevel: "HIGH" }, imageConfig },
  });
  const img = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
  if (!img) throw new Error(`sem imagem: ${JSON.stringify(json).slice(0, 600)}`);
  await writeFile(out, Buffer.from(img.data, "base64"));
  console.log(`${out}  ${img.mimeType}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
} else if (mode === "layers") {
  const [src, aspect = "16:9"] = rest;
  const b = await readFile(src);
  const json = await post(
    `${BASE}/interactions`,
    {
      model: MODEL,
      input: [{ type: "text", text: prompt }, { type: "image", mime_type: mime(src), data: b.toString("base64") }],
      response_modalities: ["text", "image"],
      response_format: { type: "image", mime_type: "image/png", background: "transparent", aspect_ratio: aspect, image_size: "2K" },
      generation_config: { thinking_level: "high" },
    },
    { "Api-Revision": "2026-05-20" },
  );
  const imgs = (json.steps ?? [])
    .filter((s) => s.type === "model_output")
    .flatMap((s) => s.content ?? [])
    .filter((c) => c.type === "image");
  if (!imgs.length) throw new Error(`sem camadas: ${JSON.stringify(json).slice(0, 600)}`);
  let i = 0;
  for (const c of imgs) await writeFile(`${out}-${++i}.png`, Buffer.from(c.data, "base64"));
  console.log(`${imgs.length} camadas em ${out}-N.png  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
} else {
  throw new Error(`modo desconhecido: ${mode}`);
}
