// QA no Chrome headless de verdade, via CDP. Mede por script o que a captura só sugere:
// rolagem horizontal, imagens, texto abaixo de 14px, alvos de toque, texto cortado,
// H1 em até duas linhas, cards e rótulos vizinhos iguais, contraste do texto sobre as
// fotos (hero, cada quadro da obra, porta do fechamento), a régua da obra, menu,
// carrossel, botão do header e movimento (com e sem "menos movimento").
// Salva capturas da página inteira em tests/shots/.
//
// Uso: npm run serve (em outro terminal) e depois npm run test:browser [url]
// Sai com código 1 se alguma verificação falhar.

import { spawn, execFileSync } from "node:child_process";
import { mkdtemp, rm, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SHOTS = join(ROOT, "tests", "shots");
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const URL = process.argv[2] ?? "http://127.0.0.1:4352/";
const PORT = 9352;

// QA-01 e RSP-08: desktop largo, laptop, tablet e a faixa de celulares.
const VIEWPORTS = [
  { name: "1920", width: 1920, height: 1080 },
  { name: "1440", width: 1440, height: 900 },
  { name: "1280-baixo", width: 1280, height: 720 },
  { name: "1180", width: 1180, height: 820 },
  { name: "1024", width: 1024, height: 768, mobile: true },
  { name: "768", width: 768, height: 1024, mobile: true },
  { name: "414", width: 414, height: 896, mobile: true },
  { name: "390", width: 390, height: 844, mobile: true },
  { name: "375", width: 375, height: 812, mobile: true },
  { name: "360", width: 360, height: 780, mobile: true },
  { name: "320", width: 320, height: 640, mobile: true },
];

const results = [];
const check = (ok, label, detail = "") => {
  results.push({ ok, line: `${ok ? "PASS" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}` });
};

const profile = await mkdtemp(join(tmpdir(), "df-qa-"));
const chrome = spawn(
  CHROME,
  ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--hide-scrollbars", "--no-first-run", "about:blank"],
  { stdio: "ignore" },
);

let exitCode = 1;
try {
  await mkdir(SHOTS, { recursive: true });
  const ws = new WebSocket(await pageSocketUrl());
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });

  let seq = 0;
  const waiting = new Map();
  const listeners = new Set();
  ws.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id) { waiting.get(msg.id)?.(msg); waiting.delete(msg.id); }
    else for (const fn of listeners) fn(msg);
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      waiting.set(id, (msg) => (msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
      ws.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (fn, ...args) => {
    const res = await send("Runtime.evaluate", {
      expression: `(${fn})(...${JSON.stringify(args)})`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description ?? "erro no evaluate");
    return res.result.value;
  };
  const consoleErrors = [];
  listeners.add((msg) => {
    if (msg.method === "Runtime.exceptionThrown") consoleErrors.push(msg.params.exceptionDetails.exception?.description);
    if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") consoleErrors.push(msg.params.entry.text);
  });

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Log.enable");
  // Entradas desligadas nas medições: o estado final é o que se mede (MOV-29).
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

  const setViewport = async (vp, height = vp.height) => {
    await send("Emulation.setDeviceMetricsOverride", { width: vp.width, height, deviceScaleFactor: 1, mobile: Boolean(vp.mobile) });
    await send("Emulation.setTouchEmulationEnabled", vp.mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  };

  async function load(vp) {
    await setViewport(vp);
    await send("Page.navigate", { url: URL });
    await evaluate(async () => {
      const deadline = Date.now() + 15000;
      while ((document.readyState !== "complete" || !window.__dfReady) && Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 50));
      }
      for (const img of document.images) img.loading = "eager";
      await document.fonts.ready;
      await Promise.all([...document.images].map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; }))));
      // Decodifica tudo antes da captura de página inteira: fora da janela, o Chrome
      // deixaria a foto ainda não decodificada em branco na imagem.
      await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
      for (const el of document.querySelectorAll("[data-reveal]")) el.classList.add("is-visible");
    });
    await sleep(150);
  }

  for (const vp of VIEWPORTS) {
    await load(vp);
    const m = await evaluate((isMobile, deviceWidth) => {
      const doc = document.documentElement;
      // Contra a largura do aparelho, não innerWidth (QA-12).
      const overflow = Math.max(doc.scrollWidth, window.innerWidth) - deviceWidth;
      const out = { overflow, brokenImages: [], smallText: [], smallTargets: [], clipped: [] };
      const shown = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";

      for (const img of document.images) {
        // A foto noturna dos projetos só baixa com mouse e perto da tela: vazia de propósito.
        if (img.dataset.src && !img.getAttribute("src")) continue;
        if (!img.complete || img.naturalWidth === 0) out.brokenImages.push(img.currentSrc || img.src);
      }

      // Texto visível abaixo de 14px (TIP-10).
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.textContent.trim()) continue;
        const el = node.parentElement;
        if (el.closest(".visually-hidden, dialog:not([open]), .skip-link, svg")) continue;
        if (!shown(el)) continue;
        if (parseFloat(getComputedStyle(el).fontSize) < 14) out.smallText.push(`${node.textContent.trim().slice(0, 30)} ${getComputedStyle(el).fontSize}`);
      }

      // Alvos: 24×24 sempre (WCAG 2.5.8) e 40 de altura no celular (CTL-09).
      const minH = isMobile ? 40 : 24;
      for (const el of document.querySelectorAll("a[href], button")) {
        if (el.closest("dialog:not([open])") || el.classList.contains("skip-link") || !shown(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0) continue;
        if (r.width < 24 || r.height < minH) {
          out.smallTargets.push(`${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 24)} ${Math.round(r.width)}×${Math.round(r.height)}`);
        }
      }

      // Texto cortado: conteúdo maior que a própria caixa.
      for (const el of document.querySelectorAll("h1, h2, h3, p, .btn, .tag, .nav__link, .filter, .carta__autor, .aba__titulo, .aba__texto")) {
        if (!shown(el)) continue;
        if (el.scrollWidth > el.clientWidth + 1) out.clipped.push(el.textContent.trim().slice(0, 30));
      }

      // Cards da mesma linha com a mesma altura (CRD-11) e rótulos vizinhos com o mesmo
      // número de linhas (TXT-01).
      const rowsOf = (selector, measure) => {
        const rows = new Map();
        for (const el of document.querySelectorAll(selector)) {
          if (!shown(el)) continue;
          const r = el.getBoundingClientRect();
          const key = Math.round(r.top + window.scrollY);
          rows.set(key, [...(rows.get(key) ?? []), measure(el, r)]);
        }
        return [...rows.values()].filter((v) => v.length > 1).map((v) => Math.max(...v) - Math.min(...v));
      };
      const lines = (el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
      out.cardRows = [".project"].flatMap((s) => rowsOf(s, (_, r) => r.height));
      out.labelRows = [".project h3"].flatMap((s) =>
        rowsOf(s, (el) => lines(el)),
      );

      // Header: logo, menu e ações sem se tocar e dentro da faixa.
      const bar = document.querySelector(".header__bar").getBoundingClientRect();
      const logo = document.querySelector(".header__logo").getBoundingClientRect();
      const nav = document.querySelector(".nav");
      const actions = document.querySelector(".header__actions").getBoundingClientRect();
      if (shown(nav)) {
        const n = nav.getBoundingClientRect();
        out.headerGap = Math.round(Math.min(n.left - logo.right, actions.left - n.right));
      } else {
        out.headerGap = Math.round(actions.left - logo.right);
      }
      out.headerInside = actions.right <= bar.right + 0.5 && logo.left >= bar.left - 0.5;
      // Sobretítulos em uma linha (TXT-01) e nenhum texto de apoio acima de 3 linhas no celular (RSP-04).
      out.overlineWrap = [...document.querySelectorAll(".overline")].filter((el) => shown(el) && lines(el) > 1).map((el) => el.textContent.trim());
      out.longText = isMobile && deviceWidth <= 640
        ? [...document.querySelectorAll(".section-head__text, .hero__lead, .contato__text")].filter((el) => shown(el) && lines(el) > 3).map((el) => el.textContent.trim().slice(0, 30))
        : [];
      const h1 = document.querySelector("h1");
      out.h1Lines = lines(h1);
      const hero = document.querySelector(".hero__stage").getBoundingClientRect();
      out.heroFull = hero.bottom >= window.innerHeight - 1;
      out.height = doc.scrollHeight;
      return out;
    }, Boolean(vp.mobile), vp.width);

    check(m.overflow <= 0, `${vp.name}: sem rolagem horizontal`, m.overflow > 0 ? `${m.overflow}px a mais` : "");
    check(m.brokenImages.length === 0, `${vp.name}: imagens carregadas`, m.brokenImages.join(", "));
    check(m.smallText.length === 0, `${vp.name}: nenhum texto abaixo de 14px`, m.smallText.slice(0, 4).join("; "));
    check(m.smallTargets.length === 0, `${vp.name}: alvos de toque no tamanho mínimo`, m.smallTargets.slice(0, 4).join("; "));
    check(m.clipped.length === 0, `${vp.name}: nenhum texto cortado`, m.clipped.join("; "));
    check(m.headerGap >= 24 && m.headerInside, `${vp.name}: header sem itens encostados`, `${m.headerGap}px de folga`);
    check(m.overlineWrap.length === 0, `${vp.name}: sobretítulos em uma linha`, m.overlineWrap.join("; "));
    check(m.longText.length === 0, `${vp.name}: texto de apoio em até 3 linhas no celular`, m.longText.join("; "));
    check(m.h1Lines <= 2, `${vp.name}: H1 em até duas linhas (HER-05)`, `${m.h1Lines} linhas`);
    check(m.heroFull, `${vp.name}: hero ocupa a tela inteira (HER-01)`);
    check(m.cardRows.every((d) => d < 1), `${vp.name}: cards da mesma linha com a mesma altura`, m.cardRows.join(", "));
    check(m.labelRows.every((d) => d === 0), `${vp.name}: rótulos vizinhos com o mesmo número de linhas`, m.labelRows.join(", "));

    // Captura além da janela, sem redimensionar: com a janela na altura da página,
    // o 100svh do hero cresceria junto e a captura mentiria.
    const shot = await send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: vp.width, height: m.height, scale: 1 },
    });
    await writeFile(join(SHOTS, `${vp.name}.png`), Buffer.from(shot.data, "base64"));
  }

  // ---------- Contraste do texto sobre foto e lente (A11-01) ----------
  // Some com o texto, fotografa o fundo e mede o pixel mais claro (percentil 98) atrás
  // de cada linha. Texto grande (≥24px) pede 3:1; o resto, 4,5:1. Mede o hero parado, a
  // obra em cada quadro (com as cenas vivas) e o fechamento.
  async function contrast(name, selectors) {
    const boxes = await evaluate((sel) => {
      const els = [...document.querySelectorAll(sel)];
      const out = [];
      for (const el of els) {
        if (el.getClientRects().length === 0) continue;
        const style = getComputedStyle(el);
        if (Number(style.opacity) < 0.99 || el.closest(".obra__act.is-live .obra__etapa:not(.is-active)")) continue;
        const large = parseFloat(style.fontSize) >= 24;
        const range = document.createRange();
        range.selectNodeContents(el);
        for (const r of range.getClientRects()) {
          if (r.width < 2 || r.bottom > window.innerHeight || r.top < 0) continue;
          out.push({ label: el.textContent.trim().slice(0, 24), large, color: style.color, x: r.left, y: r.top, w: r.width, h: r.height });
        }
      }
      for (const el of els) el.style.setProperty("color", "transparent");
      return out;
    }, selectors);
    await sleep(100);
    const shot = await send("Page.captureScreenshot", { format: "png" });
    await evaluate((sel) => { for (const el of document.querySelectorAll(sel)) el.style.removeProperty("color"); }, selectors);
    const png = join(profile, `contraste-${name}.png`);
    await writeFile(png, Buffer.from(shot.data, "base64"));
    let worst = Infinity, worstLabel = "", failed = false;
    for (const b of boxes) {
      const x = Math.max(0, Math.floor(b.x)), y = Math.max(0, Math.floor(b.y));
      const w = Math.max(2, Math.floor(b.w) & ~1), h = Math.max(2, Math.floor(b.h) & ~1);
      const raw = execFileSync("ffmpeg", ["-loglevel", "error", "-i", png, "-vf", `crop=${w}:${h}:${x}:${y}`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]);
      const lums = [];
      for (let i = 0; i < raw.length; i += 3) lums.push(luminance(raw[i], raw[i + 1], raw[i + 2]));
      lums.sort((a, z) => a - z);
      const bg = lums[Math.floor(lums.length * 0.98)];
      const [r, g, bl] = b.color.match(/\d+/g).map(Number);
      const fg = luminance(r, g, bl);
      const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
      const need = b.large ? 3 : 4.5;
      if (ratio < need) failed = true;
      if (ratio < worst) { worst = ratio; worstLabel = `${b.label} pede ${need}:1`; }
    }
    check(!failed && boxes.length > 0, `${name}: contraste do texto sobre o fundo`, boxes.length ? `pior ${worst.toFixed(2)}:1 em "${worstLabel}"` : "nenhum texto medido");
  }
  const scrollTo = (y) => evaluate(async (y) => {
    const s = scrollY;
    for (let k = 1; k <= 8; k++) { window.scrollTo(0, s + (y - s) * k / 8); await new Promise((r) => requestAnimationFrame(r)); }
    await new Promise((r) => setTimeout(r, 900));
  }, y);

  const HERO_TXT = ".hero__content h1 > *, .hero__content .overline, .hero__lead";
  for (const vp of VIEWPORTS.filter((v) => ["1920", "1440", "1280-baixo", "1024", "768", "390", "320"].includes(v.name))) {
    await load(vp);
    await contrast(`${vp.name} hero`, HERO_TXT);
  }

  // Cenas com movimento ligado: viva no desktop (obra em cada quadro), parada até 1024px.
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  for (const vp of VIEWPORTS.filter((v) => ["1440", "1024", "390", "320"].includes(v.name))) {
    await load(vp);
    const geo = await evaluate(() => {
      const o = document.querySelector("[data-obra]");
      const r = o.getBoundingClientRect();
      return { top: r.top + scrollY, travel: r.height - innerHeight, live: o.classList.contains("is-live"), overflow: document.documentElement.scrollWidth - innerWidth };
    });
    check(geo.overflow <= 0, `${vp.name}: sem rolagem horizontal na página`, `${geo.overflow}px`);
    if (vp.width >= 1025) {
      check(geo.live, `${vp.name}: obra fixada e viva com movimento ligado`);
      for (const p of [0.02, 0.2, 0.4, 0.6, 0.8, 0.99]) {
        await scrollTo(Math.round(geo.top + geo.travel * p));
        await contrast(`${vp.name} obra p=${p}`, ".obra__etapa.is-active .obra__num, .obra__etapa.is-active .obra__titulo, .obra__etapa.is-active .obra__texto, .obra__regua-nome");
      }
    } else {
      // Até 1024px nada se move com a rolagem (MOV-08, RSP-03): obra em trilho deslizável.
      const st = await evaluate(() => {
        const rail = document.querySelector(".obra__frames");
        return {
          live: document.querySelector("[data-obra]").classList.contains("is-live"),
          pinned: document.querySelectorAll(".sc-act--pinned").length,
          heroP: getComputedStyle(document.querySelector("[data-scene]")).getPropertyValue("--sc-p").trim(),
          scrolls: rail.scrollWidth > rail.clientWidth + 8,
          snap: getComputedStyle(rail).scrollSnapType,
          tab: rail.getAttribute("tabindex"),
          labels: [...rail.children].map((f) => getComputedStyle(f, "::after").content).filter((c) => c && c !== "none").length,
        };
      });
      check(!st.live && st.pinned === 0 && !st.heroP, `${vp.name}: nada fixa nem anda com a rolagem até 1024px`, JSON.stringify(st));
      check(st.scrolls && st.snap.startsWith("x") && st.tab === "0" && st.labels === 8, `${vp.name}: obra em trilho deslizável, focável, com o nome de cada etapa`, JSON.stringify(st));
      await scrollTo(await evaluate(() => Math.round(document.querySelector(".obra__copy").getBoundingClientRect().top + scrollY - 120)));
      await contrast(`${vp.name} obra parada`, ".obra__etapa .obra__num, .obra__etapa .obra__titulo");
    }
    // O alto do fechamento: no desktop o palco fixa ali; no celular é onde o pedido está.
    const end = await evaluate(() => Math.round(document.getElementById("contato").getBoundingClientRect().top + scrollY));
    await scrollTo(end);
    await contrast(`${vp.name} fechamento`, "#cta-titulo > *, #cta-titulo, .contato__text > *");
  }

  // ---------- Interação: régua da obra ----------
  await load(VIEWPORTS[1]);
  const reg = await evaluate(async () => {
    const o = document.querySelector("[data-obra]");
    const btn = o.querySelector('button[data-etapa="3"]');
    o.scrollIntoView({ behavior: "instant" });
    await new Promise((r) => setTimeout(r, 300));
    btn.click();
    await new Promise((r) => setTimeout(r, 1800));
    const active = [...o.querySelectorAll(".obra__etapa")].findIndex((e) => e.classList.contains("is-active"));
    const current = btn.getAttribute("aria-current");
    const pinned = o.getBoundingClientRect().top <= 0 && o.getBoundingClientRect().bottom >= innerHeight;
    const label = btn.getAttribute("aria-label");
    return { active, current, pinned, label };
  });
  check(reg.active === 3 && reg.current === "step" && reg.pinned, "a régua leva direto à etapa e marca a atual (aria-current)", JSON.stringify(reg));
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

  await load(VIEWPORTS[1]);
  const stat = await evaluate(() => ({
    pinned: document.querySelectorAll(".sc-act--pinned").length,
    reguaHidden: document.querySelector("[data-obra-regua]").hidden,
    frames: [...document.querySelectorAll(".obra__frame")].filter((f) => f.getBoundingClientRect().height > 0).length,
  }));
  check(stat.pinned === 0 && stat.reguaHidden && stat.frames === 8, "com menos movimento nada fixa e a obra vira a sequência parada", JSON.stringify(stat));

  // ---------- Interação: botão do header e menu ativo ----------
  const hdr = await evaluate(async () => {
    const cta = document.querySelector("[data-header-cta]");
    const atTop = cta.hasAttribute("data-hidden");
    document.getElementById("servicos").scrollIntoView({ block: "start", behavior: "instant" });
    await new Promise((r) => setTimeout(r, 400));
    const inMiddle = !cta.hasAttribute("data-hidden");
    const current = document.querySelector(".nav__link[aria-current]")?.getAttribute("href");
    document.getElementById("contato").scrollIntoView({ block: "center", behavior: "instant" });
    await new Promise((r) => setTimeout(r, 400));
    const atContact = cta.hasAttribute("data-hidden");
    return { atTop, inMiddle, atContact, current };
  });
  check(hdr.atTop && hdr.inMiddle && hdr.atContact, "botão do header some no hero e no contato e aparece no meio (TXT-08)", JSON.stringify(hdr));
  check(hdr.current === "#servicos", "menu marca a seção da tela", hdr.current);

  // ---------- Interação: abas de serviços (APG, SEC-15) ----------
  const ab = await evaluate(async () => {
    const tabs = [...document.querySelectorAll('[data-abas] [role="tab"]')];
    const vis = () => [...document.querySelectorAll(".painel-servico")].filter((p) => getComputedStyle(p).visibility === "visible" && !p.inert).map((p) => p.id);
    const before = { sel: tabs.findIndex((t) => t.getAttribute("aria-selected") === "true"), vis: vis() };
    await new Promise((r) => setTimeout(r, 7000)); // não troca sozinha
    const still = tabs.findIndex((t) => t.getAttribute("aria-selected") === "true");
    tabs[2].click();
    await new Promise((r) => setTimeout(r, 1200));
    const clicked = { sel: tabs.findIndex((t) => t.getAttribute("aria-selected") === "true"), vis: vis() };
    tabs[2].focus();
    tabs[2].dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    await new Promise((r) => setTimeout(r, 1200));
    const end = { sel: tabs.findIndex((t) => t.getAttribute("aria-selected") === "true"), focus: document.activeElement === tabs[3], tabbable: tabs.filter((t) => t.tabIndex === 0).length };
    const ind = document.querySelector(".abas__indicador").getBoundingClientRect();
    const t3 = tabs[3].getBoundingClientRect();
    const images = [...document.querySelectorAll(".painel-servico img")].length;
    return { before, still, clicked, end, indOk: Math.abs(ind.top - t3.top) < 2 && Math.abs(ind.height - t3.height) < 2, images };
  });
  check(ab.images === 4 && ab.before.sel === 0 && ab.before.vis.join() === "painel-pronta", "serviços: quatro abas, cada uma com a sua foto", JSON.stringify(ab));
  check(ab.still === 0, "serviços: as abas não trocam sozinhas (SEC-15)");
  check(ab.clicked.sel === 2 && ab.clicked.vis.join() === "painel-financiamento", "serviços: clicar troca a aba e a foto, e só a ativa fica acessível", JSON.stringify(ab.clicked));
  check(ab.end.sel === 3 && ab.end.focus && ab.end.tabbable === 1 && ab.indOk, "serviços: teclado da APG (End), uma aba no Tab e a linha na ativa (MOT-07)", JSON.stringify(ab.end));

  // ---------- Interação: pilha de depoimentos (desktop e celular) ----------
  for (const name of ["1440", "390"]) {
    await load(VIEWPORTS.find((v) => v.name === name));
    const pl = await evaluate(async () => {
      const topName = () => document.querySelector(".carta.is-top .carta__autor span").textContent;
      const hiddenOthers = () => [...document.querySelectorAll(".carta:not(.is-top)")].every((c) => c.getAttribute("aria-hidden") === "true" && c.inert);
      const first = topName();
      const ok0 = hiddenOthers() && !document.querySelector("[data-pilha-controles]").hidden;
      document.querySelector("[data-pilha-next]").click();
      await new Promise((r) => setTimeout(r, 1000));
      const second = topName();
      const status = document.querySelector("[data-pilha-status]").textContent;
      document.querySelector("[data-pilha-prev]").click();
      await new Promise((r) => setTimeout(r, 1000));
      const back = topName();
      const pilha = document.querySelector("[data-pilha]");
      const r = pilha.getBoundingClientRect();
      return { first, second, back, status, ok0, ok1: hiddenOthers(), inside: r.right <= innerWidth + 1 };
    });
    check(pl.ok0 && pl.first !== pl.second && pl.back === pl.first && pl.ok1 && pl.status.includes(pl.second) && pl.inside,
      `${name}: a pilha embaralha pelas setas, volta, avisa quem fala e só a de cima fica acessível`, JSON.stringify(pl));
  }
  // Arrastar a carta de cima (dedo) também embaralha.
  {
    const box = await evaluate(() => {
      const c = document.querySelector(".carta.is-top");
      c.scrollIntoView({ block: "center", behavior: "instant" });
      const r = c.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, name: c.querySelector(".carta__autor span").textContent };
    });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box.x, y: box.y, button: "left", clickCount: 1 });
    for (let k = 1; k <= 10; k++) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: box.x - k * 18, y: box.y, button: "left", buttons: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x - 180, y: box.y, button: "left", clickCount: 1 });
    await sleep(1000);
    const after = await evaluate(() => document.querySelector(".carta.is-top .carta__autor span").textContent);
    check(after !== box.name, "arrastar a carta de cima para o lado embaralha a pilha", `${box.name} → ${after}`);
  }

  // ---------- Interação: projetos (a luz acende no mouse; no toque nem baixa) ----------
  await load(VIEWPORTS.find((v) => v.name === "1440"));
  const luz = await evaluate(async () => {
    const card = document.querySelector(".project--acende");
    card.scrollIntoView({ block: "center", behavior: "instant" });
    await new Promise((r) => setTimeout(r, 1500));
    const img = card.querySelector(".project__noite img");
    return { loaded: img.complete && img.naturalWidth > 0, pinned: document.querySelectorAll("#projetos.sc-act--pinned").length };
  });
  const r = await evaluate(() => { const e = document.querySelector(".project--acende .project__media").getBoundingClientRect(); return { x: e.left + e.width / 2, y: e.top + e.height / 2 }; });
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: r.x, y: r.y });
  await sleep(1200);
  const lit = await evaluate(() => getComputedStyle(document.querySelector(".project--acende .project__noite")).opacity);
  check(luz.loaded && lit === "1" && luz.pinned === 0, "projetos: grade parada e, com o mouse, a casa entregue acende", JSON.stringify({ ...luz, lit }));
  await load(VIEWPORTS.find((v) => v.name === "390"));
  const toque = await evaluate(async () => {
    document.getElementById("projetos").scrollIntoView({ behavior: "instant" });
    await new Promise((r) => setTimeout(r, 1200));
    return [...document.querySelectorAll(".project__noite img")].filter((i) => i.getAttribute("src")).length;
  });
  check(toque === 0, "projetos: no toque a foto noturna nem baixa", String(toque));

  // ---------- Interação: menu do celular ----------
  const mob = await evaluate(async () => {
    const open = document.querySelector("[data-menu-open]");
    const menu = document.querySelector("[data-menu]");
    open.focus();
    open.click();
    await new Promise((r) => setTimeout(r, 50));
    const opened = menu.open && open.getAttribute("aria-expanded") === "true";
    const modal = menu.matches(":modal");
    menu.querySelector("[data-menu-close]").click();
    await new Promise((r) => setTimeout(r, 300));
    return { opened, modal, closed: !menu.open, focusBack: document.activeElement === open };
  });
  check(mob.opened && mob.modal, "menu do celular abre como modal (CTL-18)");
  check(mob.closed && mob.focusBack, "fechar devolve o foco ao botão que abriu");

  // ---------- Movimento (com animação ligada) ----------
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await setViewport(VIEWPORTS[1]);
  await send("Page.navigate", { url: URL });
  const motion = await evaluate(async () => {
    const lcp = new Promise((resolve) => {
      new PerformanceObserver((list) => resolve(list.getEntries().at(-1))).observe({ type: "largest-contentful-paint", buffered: true });
    });
    while (document.readyState === "loading") await new Promise((r) => setTimeout(r, 20));
    const names = [...new Set(document.getAnimations().map((a) => a.animationName))];
    const photo = document.querySelector(".plane--casa");
    const photoOpacity = getComputedStyle(photo).opacity;
    const entry = await lcp;
    const lcpEl = entry?.element;
    while (!window.__dfReady) await new Promise((r) => setTimeout(r, 20));
    const card = document.querySelector("#depoimentos-titulo[data-reveal]");
    const hiddenBefore = getComputedStyle(card).opacity === "0";
    card.scrollIntoView({ block: "center", behavior: "instant" });
    await new Promise((r) => setTimeout(r, 1500));
    const shownAfter = getComputedStyle(card).opacity === "1";
    const ind = document.querySelector("[data-nav-indicator]");

    // Âncora do header: rola com curva (passa por posições intermediárias), para logo
    // abaixo do header e leva o foco para a seção.
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 100));
    document.querySelector('.nav__link[href="#projetos"]').click();
    const samples = [];
    for (let i = 0; i < 20; i++) { await new Promise((r) => setTimeout(r, 80)); samples.push(Math.round(window.scrollY)); }
    const target = document.getElementById("projetos");
    const headerBottom = document.querySelector("[data-header]").getBoundingClientRect().bottom;
    const landed = Math.round(target.getBoundingClientRect().top - headerBottom);
    const intermediate = samples.filter((y) => y > 0 && y < samples.at(-1)).length;
    const anchor = { landed, intermediate, focus: document.activeElement === target, hash: location.hash };
    return {
      anchor,
      names, photoOpacity,
      lcp: lcpEl ? `${lcpEl.tagName.toLowerCase()}.${lcpEl.className || ""}` : "nenhum",
      lcpReveal: Boolean(lcpEl?.closest("[data-reveal]")),
      lcpTime: Math.round(entry?.startTime ?? 0),
      hiddenBefore, shownAfter,
      indicatorReady: ind.hasAttribute("data-ready"),
    };
  });
  check(motion.names.includes("enter-rise") && motion.names.includes("enter-fade") && motion.names.includes("photo-settle"), "abertura do hero e foto assentando rodam em CSS", motion.names.join(", "));
  check(motion.photoOpacity === "1", "a foto do hero nunca nasce invisível (MOV-28)");
  check(!motion.lcpReveal, "o maior elemento da tela não depende da entrada por JS", `LCP: ${motion.lcp} em ${motion.lcpTime}ms`);
  check(motion.hiddenBefore && motion.shownAfter, "cards entram quando chegam na tela (MOV-04)");
  check(motion.indicatorReady, "destaque do menu posicionado e pronto para correr");
  check(motion.anchor.intermediate >= 3 && Math.abs(motion.anchor.landed - 16) <= 2 && motion.anchor.focus && motion.anchor.hash === "#projetos", "âncora do header rola suave, para 16px abaixo do header e leva o foco", JSON.stringify(motion.anchor));

  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url: URL });
  const reduced = await evaluate(async () => {
    while (document.readyState !== "complete" || !window.__dfReady) await new Promise((r) => setTimeout(r, 20));
    await new Promise((r) => setTimeout(r, 100));
    const hidden = [...document.querySelectorAll("[data-reveal]")].filter((el) => getComputedStyle(el).opacity !== "1").length;
    return { running: document.getAnimations().filter((a) => a.playState === "running").length, hidden };
  });
  check(reduced.running === 0 && reduced.hidden === 0, "com menos movimento, nada anima e tudo já aparece (A11-03)", JSON.stringify(reduced));

  check(consoleErrors.length === 0, "nenhum erro no console", consoleErrors.join(" | "));

  console.log(results.map((r) => r.line).join("\n"));
  const fails = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - fails}/${results.length} passaram. Capturas em tests/shots/`);
  exitCode = fails ? 1 : 0;
  ws.close();
} catch (error) {
  console.error(error);
} finally {
  chrome.kill();
  await rm(profile, { recursive: true, force: true }).catch(() => {});
  process.exit(exitCode);
}

function luminance(r, g, b) {
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

async function pageSocketUrl() {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error("Chrome não respondeu no CDP");
}
