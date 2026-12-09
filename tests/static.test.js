// Invariantes do HTML, do CSS e dos assets, sem navegador. Uso: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, statSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(join(ROOT, file), "utf8");
const pages = ["index.html", "404.html"];
const html = read("index.html");
const css = read("styles.css");
const js = read("main.js");

// Texto visível aproximado: sem tags, scripts, estilos, sprite nem comentários.
const visibleText = (source) =>
  source
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, "")
    .replace(/<[^>]+>/g, " ");

// CSS sem o bloco de tokens do :root (onde as cores e medidas nascem).
const cssComponents = css.slice(css.indexOf("/* Tablet (RSP-01) */"));

test("CSP autoriza exatamente o script inline de boot", () => {
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(inline.length, 1, "só um script inline executável");
  const hash = createHash("sha256").update(inline[0]).digest("base64");
  assert.match(html, new RegExp(`'sha256-${hash.replace(/[+/=]/g, "\\$&")}'`));
});

test("JSON-LD válido e com @id (SEO-03)", () => {
  const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(block, "sem JSON-LD");
  const data = JSON.parse(block[1]);
  assert.ok(data["@id"], "sem @id");
  assert.equal(data.name, "DF Construções");
});

test("um h1 por página e títulos sem pular nível (SEO-01)", () => {
  for (const page of pages) {
    const levels = [...read(page).matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    assert.equal(levels.filter((l) => l === 1).length, 1, `${page}: um h1`);
    levels.reduce((prev, level) => {
      assert.ok(level <= prev + 1, `${page}: h${prev} seguido de h${level}`);
      return level;
    });
  }
});

test("toda imagem declara largura, altura e alt (IMG-08, IMG-10)", () => {
  for (const page of pages) {
    for (const [tag] of read(page).matchAll(/<img\b[^>]*>/g)) {
      assert.match(tag, /\swidth="\d+"/, `sem width: ${tag}`);
      assert.match(tag, /\sheight="\d+"/, `sem height: ${tag}`);
      assert.match(tag, /\salt="[^"]*"/, `sem alt: ${tag}`);
    }
  }
});

test("a foto do hero carrega sem lazy e com prioridade (PRF-20)", () => {
  const hero = html.match(/<img\b[^>]*src="img\/hero-[^"]+"[^>]*>/)[0];
  assert.doesNotMatch(hero, /loading="lazy"/);
  assert.match(hero, /fetchpriority="high"/);
  assert.match(html, /<link rel="preload" href="img\/hero-casa-v1\.webp"/);
});

test("todo asset local referenciado existe e não está vazio", () => {
  const refs = new Set();
  for (const page of pages) {
    const source = read(page);
    for (const [, url] of source.matchAll(/\s(?:src|href|srcset)="([^"#?]+)"/g)) refs.add(url.split(/\s+/)[0]);
  }
  for (const [, url] of css.matchAll(/url\("?([^")]+)"?\)/g)) refs.add(url);
  for (const ref of refs) {
    if (/^(https?:|mailto:|tel:|data:)/.test(ref) || ref === "./" || ref === "/") continue;
    const file = join(ROOT, ref.replace(/^\//, ""));
    assert.ok(existsSync(file), `não existe: ${ref}`);
    assert.ok(statSync(file).size > 0, `vazio: ${ref}`);
  }
});

test("logo sem o retângulo de fundo e com os grupos originais", () => {
  const logo = read("img/logo.svg");
  assert.doesNotMatch(logo, /id="background"/);
  for (const id of ["buildings", "monogram", "construcoes"]) assert.match(logo, new RegExp(`id="${id}"`));
  const mono = read("img/logo-monograma.svg");
  assert.doesNotMatch(mono, /id="construcoes"|id="background"/);
});

test("toda âncora interna aponta para um id que existe", () => {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(target), `#${target} não existe`);
  for (const [, target] of html.matchAll(/aria-controls="([^"]+)"/g)) assert.ok(ids.has(target), `${target} não existe`);
});

test("copy sem travessão, exclamação nem texto provisório (CPY-03, TXT-06)", () => {
  for (const page of pages) {
    const text = visibleText(read(page));
    assert.doesNotMatch(text, /[—–!]/, `${page}: travessão ou exclamação`);
    assert.doesNotMatch(text, /lorem|ipsum|\[[^\]]*\]/i, `${page}: texto provisório`);
    assert.doesNotMatch(text, /\b(TODO|FIXME|XXX)\b/, `${page}: marcador de pendência`);
    assert.doesNotMatch(text, /\b(pra|pro)\b/i, `${page}: "pra" ou "pro" (CPY-15)`);
  }
});

test("sem prova por volume ou tempo de mercado (pedido do cliente)", () => {
  const text = visibleText(html);
  assert.doesNotMatch(text, /desde\s+\d{4}|\d+\+|anos de experiência|obras entregues/i);
});

test("um só texto de CTA principal no site (TXT-08)", () => {
  const labels = new Set(
    [...html.matchAll(/<a class="btn btn--primary[^"]*"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => m[1].replace(/<[^>]+>/g, "").trim()),
  );
  assert.deepEqual([...labels], ["Solicitar orçamento"]);
});

test("metadados básicos (SEO-02, SEO-09)", () => {
  assert.match(html, /<html lang="pt-BR">/);
  assert.match(html, /<meta name="viewport"/);
  assert.match(html, /<link rel="icon"/);
  const description = html.match(/<meta name="description" content="([^"]+)">/)[1];
  assert.ok(description.length <= 160, `descrição com ${description.length} caracteres`);
  assert.match(html, /<meta name="robots" content="noindex/, "prévia fora do Google (SEO-06)");
});

test("CSS sem sombra, brilho nem transition: all (FOR-01, MOV-19)", () => {
  assert.doesNotMatch(css, /box-shadow|text-shadow|drop-shadow/);
  assert.doesNotMatch(css, /transition:\s*all|transition-property:\s*all/);
  assert.doesNotMatch(css, /ease-in[^-]|ease-in-out/, "interface nunca usa ease-in (MOV-16)");
});

test("nenhuma cor solta fora dos tokens (DSY-01)", () => {
  const loose = cssComponents
    .replace(/@media \(forced-colors: active\)[\s\S]*?\n\}/, "")
    .split("\n")
    .filter((line) => /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(line));
  assert.deepEqual(loose, []);
});

test("nenhum texto abaixo de 14px e tamanhos em múltiplo de 4 (TIP-10, ESP-10)", () => {
  for (const [, size] of css.matchAll(/--fs-[a-z0-9]+:\s*(\d+)px/g)) assert.ok(Number(size) >= 14, `--fs ${size}px`);
  for (const [, size] of css.matchAll(/font:\s*\d+\s+(\d+)px/g)) {
    assert.ok(Number(size) >= 14, `font ${size}px`);
    assert.equal(Number(size) % 4, 0, `font ${size}px fora do múltiplo de 4`);
  }
});

test("nenhuma URL temporária do Figma sobrou", () => {
  for (const file of [...pages, "styles.css", "main.js"]) assert.doesNotMatch(read(file), /figma\.com\/api/, file);
});

test("conteúdo provisório marcado com data-provisorio", () => {
  // Diagnóstico: lista o que precisa de conteúdo real antes de publicar (TXT-06, CPY-05).
  const marked = [...html.matchAll(/<(\w+)\b[^>]*data-provisorio[^>]*>([^<]*)/g)].map(([tag, name, text]) => {
    const src = tag.match(/src="([^"]+)"/);
    return src ? src[1] : `${name}: ${text.trim() || "(bloco)"}`;
  });
  assert.ok(marked.length > 0);
  console.log(`  provisórios (${marked.length}): ${marked.join(" · ")}`);
  if (/whatsapp:\s*""/.test(js)) console.log("  WhatsApp sem número: os botões de orçamento abrem a conversa no Instagram");
});
