// DF Construções, landing. Sem dependências: o HTML é todo estático e funciona sem
// este arquivo. Aqui só comportamento: contato, menu do celular, destaque que corre
// (MOV-31), carrossel, entradas na rolagem (MOV-04) e as cenas da rolagem: o hero em
// camadas, a obra que sobe etapa por etapa e a régua (sobre o motor scrollcraft.js).

// ---------- Configuração ----------
// whatsapp: só números com DDI e DDD (ex.: "5568999999999"). Vazio, os botões de
// orçamento abrem a conversa no Instagram (o único canal real que temos hoje).
const CONFIG = {
  whatsapp: "",
  mensagem: "Olá, vim pelo site e quero um orçamento.",
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const scrollBehavior = () => (reduceMotion.matches ? "instant" : "smooth");

if (CONFIG.whatsapp) {
  const href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(CONFIG.mensagem)}`;
  for (const link of document.querySelectorAll("[data-contato]")) link.href = href;
}

// ---------- Rolagem das âncoras ----------
// Curva própria, com saída e chegada suaves; a duração cresce com a distância, para
// um salto curto não arrastar e um longo não disparar. Para no primeiro gesto da
// pessoa (roda, toque, tecla). Com menos movimento, vai direto (A11-03).
const header = document.querySelector("[data-header]");
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
let scrollFrame = 0;

function stopScroll() {
  if (scrollFrame) cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
}
for (const type of ["wheel", "touchstart", "keydown"]) window.addEventListener(type, stopScroll, { passive: true });

// Rola até `top` com a curva própria; `arrive` roda na chegada (ou na hora, com menos
// movimento). Usada pelas âncoras e pela régua da obra.
function scrollToY(top, arrive = () => {}) {
  stopScroll();
  const start = window.scrollY;
  const distance = top - start;
  if (reduceMotion.matches || Math.abs(distance) < 2) {
    window.scrollTo(0, top);
    arrive();
    return;
  }
  const duration = Math.min(1400, Math.max(700, Math.abs(distance) * 0.35));
  const startTime = performance.now();
  const frame = (now) => {
    const progress = Math.min(1, (now - startTime) / duration);
    window.scrollTo(0, start + distance * easeInOutCubic(progress));
    if (progress < 1) scrollFrame = requestAnimationFrame(frame);
    else { scrollFrame = 0; arrive(); }
  };
  scrollFrame = requestAnimationFrame(frame);
}

function scrollToSection(target, hash) {
  // Para no topo para "Início"; nas outras, logo abaixo do header, com 16px de respiro.
  const offset = (header?.getBoundingClientRect().bottom ?? 0) + 16;
  const top = target.id === "inicio" ? 0 : Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
  scrollToY(top, () => {
    history.pushState(null, "", hash);
    // O foco vai para a seção, para o teclado e o leitor de tela seguirem dali.
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  });
}

document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
  const hash = link.getAttribute("href");
  const target = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
  if (!target) return;
  event.preventDefault();
  scrollToSection(target, hash);
});

// ---------- Destaque que corre de um item ao outro (MOV-31) ----------
// O indicador cobre a faixa inteira e é recortado por clip-path até o item ativo:
// anima o recorte, nunca a largura (MOV-19).
function placeIndicator(indicator, container, item) {
  if (!indicator || !container || !item) return;
  const box = indicator.getBoundingClientRect();
  const rect = item.getBoundingClientRect();
  if (box.width === 0) return;
  indicator.style.setProperty("--ind-l", `${Math.round(rect.left - box.left)}px`);
  indicator.style.setProperty("--ind-r", `${Math.round(box.right - rect.right)}px`);
  indicator.style.setProperty("--ind-t", `${Math.round(rect.top - box.top)}px`);
  indicator.style.setProperty("--ind-b", `${Math.round(box.bottom - rect.bottom)}px`);
  if (!indicator.hasAttribute("data-ready")) {
    // Primeira posição sem animação; as próximas correm.
    requestAnimationFrame(() => requestAnimationFrame(() => indicator.setAttribute("data-ready", "")));
  }
}

// ---------- Menu principal: item da seção visível ----------
const navList = document.querySelector("[data-nav]");
const navIndicator = document.querySelector("[data-nav-indicator]");
const navLinks = navList ? [...navList.querySelectorAll("a[href^='#']")] : [];
let activeLink = navLinks.find((a) => a.hasAttribute("aria-current")) ?? navLinks[0];

function setActiveLink(link) {
  if (!link) return;
  activeLink = link;
  for (const a of navLinks) {
    if (a === link) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  }
  placeIndicator(navIndicator, navList, link);
}

const sections = navLinks
  .map((a) => document.getElementById(a.getAttribute("href").slice(1)))
  .filter(Boolean);

if ("IntersectionObserver" in window && sections.length) {
  const spy = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        setActiveLink(navLinks.find((a) => a.getAttribute("href") === `#${entry.target.id}`));
      }
    },
    // Conta como ativa a seção que cruza a faixa do meio da tela.
    { rootMargin: "-45% 0px -50% 0px" },
  );
  for (const section of sections) spy.observe(section);
}

// ---------- Botão do header só fora do hero e do contato (TXT-08, HER-04) ----------
const headerCta = document.querySelector("[data-header-cta]");
const pageCtas = [...document.querySelectorAll("[data-hero-cta], [data-contact-cta]")];
if (headerCta && pageCtas.length && "IntersectionObserver" in window) {
  const visible = new Set();
  // Na carga a hero está na tela: começa escondido para não piscar.
  if (window.scrollY < window.innerHeight * 0.5) headerCta.setAttribute("data-hidden", "");
  const ctaObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    const hide = visible.size > 0;
    headerCta.toggleAttribute("data-hidden", hide);
    if (hide && document.activeElement === headerCta) headerCta.blur();
  });
  for (const cta of pageCtas) ctaObserver.observe(cta);
}

// ---------- Menu do celular (dialog nativo: foco preso, Esc, devolve o foco) ----------
const menu = document.querySelector("[data-menu]");
const menuOpen = document.querySelector("[data-menu-open]");
menuOpen?.addEventListener("click", () => {
  menu.showModal();
  menuOpen.setAttribute("aria-expanded", "true");
});
menu?.addEventListener("close", () => menuOpen?.setAttribute("aria-expanded", "false"));
menu?.querySelector("[data-menu-close]")?.addEventListener("click", () => menu.close());
// Clique fora do conteúdo (no fundo do dialog) fecha.
menu?.addEventListener("click", (event) => { if (event.target === menu) menu.close(); });
// Link do menu fecha e deixa a âncora rolar.
for (const link of menu?.querySelectorAll("a[href^='#']") ?? []) {
  link.addEventListener("click", () => menu.close());
}
// O menu do celular não existe no desktop: se a tela crescer com ele aberto, fecha.
window.matchMedia("(min-width: 1181px)").addEventListener("change", (e) => { if (e.matches && menu?.open) menu.close(); });

// ---------- Serviços: abas com o palco de fotos (só trocam quando a pessoa manda, SEC-15) ----------
// Padrão de abas da APG: setas e Home/End movem e ativam, só a aba ativa entra no Tab.
// A foto nova sobe por cima da anterior (is-entering); a anterior fica embaixo até o fim.
const abas = document.querySelector("[data-abas]");
if (abas) {
  const lista = abas.querySelector('[role="tablist"]');
  const tabs = [...lista.querySelectorAll('[role="tab"]')];
  const paineis = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
  const indicador = document.createElement("span");
  indicador.className = "abas__indicador is-instant";
  indicador.setAttribute("aria-hidden", "true");
  lista.append(indicador);
  let atual = Math.max(0, tabs.findIndex((t) => t.getAttribute("aria-selected") === "true"));

  // Em telas largas as abas ficam empilhadas; abaixo de 1025px a lista também é vertical.
  const medir = () => {
    const tab = tabs[atual];
    indicador.style.setProperty("--ind-y", `${tab.offsetTop}px`);
    indicador.style.setProperty("--ind-h", `${tab.offsetHeight}px`);
  };
  paineis.forEach((p, i) => { if (i !== atual) p.inert = true; });

  function ativar(i, { focar = false } = {}) {
    if (i === atual) { if (focar) tabs[i].focus(); return; }
    const antes = paineis[atual];
    tabs[atual].setAttribute("aria-selected", "false");
    tabs[atual].tabIndex = -1;
    tabs[i].setAttribute("aria-selected", "true");
    tabs[i].removeAttribute("tabindex");
    if (focar) tabs[i].focus();
    for (const p of paineis) p.classList.remove("is-prev", "is-entering");
    antes.classList.remove("is-active");
    antes.classList.add("is-prev");
    antes.inert = true;
    const novo = paineis[i];
    novo.inert = false;
    novo.classList.add("is-active");
    if (!reduceMotion.matches) {
      void novo.offsetWidth; // reinicia a animação se a mesma aba voltar logo
      novo.classList.add("is-entering");
      novo.addEventListener("animationend", () => antes.classList.remove("is-prev"), { once: true });
    } else {
      antes.classList.remove("is-prev");
    }
    atual = i;
    medir();
  }

  tabs.forEach((tab, i) => tab.addEventListener("click", () => ativar(i)));
  lista.addEventListener("keydown", (event) => {
    const passo = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    let alvo = null;
    if (passo) alvo = (atual + passo + tabs.length) % tabs.length;
    else if (event.key === "Home") alvo = 0;
    else if (event.key === "End") alvo = tabs.length - 1;
    if (alvo === null) return;
    event.preventDefault();
    // Tecla repetida não anima a linha (MOV-18).
    indicador.classList.toggle("is-instant", event.repeat);
    ativar(alvo, { focar: true });
  });
  new ResizeObserver(medir).observe(lista);
  medir();
  requestAnimationFrame(() => requestAnimationFrame(() => indicador.classList.remove("is-instant")));
}

// ---------- Projetos: a luz acende no mouse ----------
// A foto noturna só existe para quem passa o mouse: em tela de toque ela nunca aparece,
// então nem baixa. Com mouse, baixa quando o card chega perto da tela.
const noites = [...document.querySelectorAll(".project__noite")];
if (noites.length && window.matchMedia("(hover: hover) and (pointer: fine)").matches && "IntersectionObserver" in window) {
  const acordar = (pic) => {
    for (const el of pic.querySelectorAll("[data-srcset]")) el.srcset = el.dataset.srcset;
    const img = pic.querySelector("img[data-src]");
    if (img) img.src = img.dataset.src;
  };
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      acordar(entry.target);
      io.unobserve(entry.target);
    }
  }, { rootMargin: "300px 0px" });
  for (const pic of noites) io.observe(pic);
}

// ---------- Depoimentos: a pilha que se embaralha (só anda quando a pessoa manda, SEC-15) ----------
// A carta de cima vai para o fundo (próximo) ou a do fundo volta para cima (anterior), pelas
// setas ou arrastando a carta de cima para o lado. Só a de cima fica no leitor de tela; o
// aviso educado diz quem está falando agora.
const pilha = document.querySelector("[data-pilha]");
if (pilha) {
  const cartas = [...pilha.querySelectorAll("[data-carta]")];
  const status = document.querySelector("[data-pilha-status]");
  const controles = document.querySelector("[data-pilha-controles]");
  let ordem = cartas.map((_, i) => i);
  let ocupada = false;

  function desenhar(anunciar = false) {
    ordem.forEach((c, pos) => {
      const carta = cartas[c];
      carta.style.setProperty("--pos", pos);
      carta.dataset.pos = pos;
      carta.classList.toggle("is-top", pos === 0);
      if (pos === 0) carta.removeAttribute("aria-hidden");
      else carta.setAttribute("aria-hidden", "true");
      carta.inert = pos !== 0;
    });
    if (anunciar) {
      const nome = cartas[ordem[0]].querySelector(".carta__autor span").textContent;
      status.textContent = `Depoimento ${cartas.indexOf(cartas[ordem[0]]) + 1} de ${cartas.length}: ${nome}`;
    }
  }

  const fim = (el, prop = "transform") => new Promise((resolve) => {
    if (reduceMotion.matches) return resolve();
    const done = () => { clearTimeout(t); resolve(); };
    const t = setTimeout(done, 800);
    el.addEventListener("transitionend", function on(e) {
      if (e.target !== el || e.propertyName !== prop) return;
      el.removeEventListener("transitionend", on);
      done();
    });
  });
  // O giro acompanha o arrasto, mas nunca passa de 8 graus.
  const mover = (el, dx) => {
    el.style.setProperty("--dx", dx.toFixed(1));
    el.style.setProperty("--rot", Math.max(-8, Math.min(8, dx * 0.04)).toFixed(2));
  };

  // Próximo: a de cima sai pelo lado do arrasto, as outras sobem já, e ela volta ao fundo.
  async function proximo(lado = -1) {
    if (ocupada) return;
    ocupada = true;
    const topo = cartas[ordem[0]];
    ordem = [...ordem.slice(1), ordem[0]];
    if (reduceMotion.matches) { desenhar(true); ocupada = false; return; }
    topo.classList.remove("is-dragging");
    topo.classList.add("is-leaving");
    mover(topo, lado * pilha.clientWidth * 0.55);
    desenhar(true);
    await fim(topo, "opacity");
    topo.classList.add("is-instant", "is-returning");
    topo.classList.remove("is-leaving");
    mover(topo, 0);
    void topo.offsetWidth;
    topo.classList.remove("is-instant", "is-returning");
    ocupada = false;
  }

  // Anterior: a do fundo vem de fora, esmaecida, direto para cima.
  async function anterior() {
    if (ocupada) return;
    ocupada = true;
    const fundo = cartas[ordem[ordem.length - 1]];
    ordem = [ordem[ordem.length - 1], ...ordem.slice(0, -1)];
    if (reduceMotion.matches) { desenhar(true); ocupada = false; return; }
    fundo.classList.add("is-instant", "is-leaving");
    mover(fundo, -pilha.clientWidth * 0.55);
    desenhar(true);
    void fundo.offsetWidth;
    fundo.classList.remove("is-instant", "is-leaving");
    mover(fundo, 0);
    await fim(fundo);
    ocupada = false;
  }

  // Arrastar a carta de cima: segue o dedo; passou do limite, embaralha; senão volta.
  let arrasto = null;
  pilha.addEventListener("pointerdown", (event) => {
    const topo = cartas[ordem[0]];
    if (ocupada || !topo.contains(event.target) || event.button !== 0) return;
    arrasto = { id: event.pointerId, x0: event.clientX, t0: performance.now(), dx: 0, el: topo };
  });
  pilha.addEventListener("pointermove", (event) => {
    if (!arrasto || event.pointerId !== arrasto.id) return;
    arrasto.dx = event.clientX - arrasto.x0;
    if (!arrasto.el.classList.contains("is-dragging")) {
      if (Math.abs(arrasto.dx) < 6) return;
      arrasto.el.classList.add("is-dragging");
      pilha.setPointerCapture(event.pointerId);
    }
    mover(arrasto.el, arrasto.dx);
  });
  const soltar = (event) => {
    if (!arrasto || event.pointerId !== arrasto.id) return;
    const { dx, t0, el } = arrasto;
    arrasto = null;
    if (!el.classList.contains("is-dragging")) return;
    const rapido = Math.abs(dx) / Math.max(1, performance.now() - t0) > 0.5;
    if (Math.abs(dx) > 96 || (rapido && Math.abs(dx) > 32)) proximo(Math.sign(dx));
    else { el.classList.remove("is-dragging"); mover(el, 0); }
  };
  pilha.addEventListener("pointerup", soltar);
  pilha.addEventListener("pointercancel", soltar);

  document.querySelector("[data-pilha-next]").addEventListener("click", () => proximo(-1));
  document.querySelector("[data-pilha-prev]").addEventListener("click", anterior);
  pilha.classList.add("is-live");
  controles.hidden = false;
  desenhar();
}

// ---------- Entradas na rolagem (MOV-04) ----------
// Sobe 12px e aparece, em cascata entre irmãos. O efeito está no CSS.
const reveals = [...document.querySelectorAll("[data-reveal]")];
const STAGGER_MS = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--stagger")) || 70;
for (const el of reveals) {
  const siblings = [...el.parentElement.children].filter((child) => child.hasAttribute("data-reveal"));
  el.style.setProperty("--reveal-delay", `${siblings.indexOf(el) * STAGGER_MS}ms`);
}
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
  );
  for (const el of reveals) observer.observe(el);
} else {
  for (const el of reveals) el.classList.add("is-visible");
}

// ---------- Cenas da rolagem (motor scrollcraft.js) ----------
// O motor fixa os palcos e publica --sc-p; o hero e o fechamento se movem só com CSS.
// Abaixo de 1025px (MOV-08, RSP-03, MOT-01) e com "menos movimento" nada fixa: hero, obra
// e fechamento viram páginas paradas e a obra vira o trilho dos oito quadros. A decisão vale para a carga da página; se o
// aparelho gira e cruza o limite, a página recarrega no mesmo ponto para trocar de modo.
const hero = document.querySelector("[data-scene]");
const obra = document.querySelector("[data-obra]");
const fineMQ = window.matchMedia("(hover: hover) and (pointer: fine)");
const wideMQ = window.matchMedia("(min-width: 1025px)");
const scenesLive = wideMQ.matches && !reduceMotion.matches;

for (const mq of [wideMQ, reduceMotion]) {
  mq.addEventListener("change", () => {
    if ((wideMQ.matches && !reduceMotion.matches) !== scenesLive) window.location.reload();
  });
}

if (!scenesLive) {
  for (const act of document.querySelectorAll("[data-scene], [data-obra], [data-contato-act]")) act.removeAttribute("data-sc-act");
}
window.ScrollCraft?.mount(document.body);

// ---------- A obra: o lote que se constrói com a rolagem (assinatura do site) ----------
// Oito quadros do mesmo lote, câmera travada. Cada quadro novo sobe de baixo para cima
// (--l, 0 a 1) com a fiada dourada na frente; o último (a luz acesa) só esmaece.
// A régua mostra a etapa e leva direto a ela. Sem o ato fixado, o CSS mostra a sequência.
const obraLive = Boolean(obra?.classList.contains("sc-act--pinned"));
const frames = obraLive ? [...obra.querySelectorAll(".obra__frame")] : [];
const etapas = obraLive ? [...obra.querySelectorAll(".obra__etapa")] : [];
const regua = obra?.querySelector("[data-obra-regua]");
const reguaBtns = regua ? [...regua.querySelectorAll("[data-etapa]")] : [];
const fiadaRotulo = obra?.querySelector("[data-obra-rotulo]");
const clamp01 = (v) => Math.min(1, Math.max(0, v));
// Linha do tempo em "quadros": o quadro k sobe entre WIPE_AT e WIPE_AT + WIPE da sua vez.
const WIPE_AT = 0.15;
const WIPE = 0.6;
const LEAD = 0.2;
const spanT = frames.length - 1 + 0.4;
let lastFrame = -1;
let lastEtapa = -1;

// Parada e estreita, a obra é um trilho horizontal: o teclado também precisa rolá-lo.
if (!obraLive && !wideMQ.matches) obra?.querySelector(".obra__frames")?.setAttribute("tabindex", "0");

if (obraLive) {
  obra.classList.add("is-live");
  regua.hidden = false;
  reguaBtns.forEach((btn, i) => {
    btn.setAttribute("aria-label", `Ir para a etapa ${i + 1}: ${etapas[i].querySelector("h3").textContent}`);
    btn.addEventListener("click", () => {
      const first = frames.findIndex((f) => Number(f.dataset.etapa) === i);
      const t = first <= 0 ? 0 : first - 1 + WIPE_AT + WIPE + 0.12;
      const rect = obra.getBoundingClientRect();
      const travel = rect.height - window.innerHeight;
      scrollToY(Math.round(rect.top + window.scrollY + ((t + LEAD) / spanT) * travel));
    });
  });
}

function drawObra() {
  const rect = obra.getBoundingClientRect();
  const vh = window.innerHeight;
  if (rect.bottom < 0 || rect.top > vh) return;
  const p = clamp01(-rect.top / Math.max(1, rect.height - vh));
  const t = p * spanT - LEAD;
  let current = 0;
  let moving = -1;
  let movingL = 0;
  for (let k = 1; k < frames.length; k++) {
    const l = clamp01((t - (k - 1) - WIPE_AT) / WIPE);
    frames[k].style.setProperty("--l", l.toFixed(4));
    if (l >= 0.5) current = k;
    if (l > 0 && l < 1) { moving = k; movingL = l; }
  }
  // A fiada só acompanha construção; a luz acesa entra sem linha.
  const wipeVisible = moving > 0 && !frames[moving].classList.contains("obra__frame--luz");
  obra.style.setProperty("--fiada-y", wipeVisible ? (1 - movingL).toFixed(4) : "1");
  // Perto do topo o rótulo passaria por baixo do header: vai para baixo da linha.
  obra.classList.toggle("is-fiada-alta", wipeVisible && 1 - movingL < 0.22);
  obra.style.setProperty("--fiada-o", wipeVisible ? Math.min(1, movingL * 6, (1 - movingL) * 6).toFixed(3) : "0");
  if (wipeVisible && moving !== lastFrame) {
    fiadaRotulo.textContent = frames[moving].dataset.label;
    lastFrame = moving;
  }
  const etapa = Number(frames[current].dataset.etapa);
  if (etapa !== lastEtapa) {
    lastEtapa = etapa;
    // O trilho anda por etapa (as etapas têm números diferentes de quadros).
    obra.style.setProperty("--regua", (etapa / Math.max(1, reguaBtns.length - 1)).toFixed(4));
    etapas.forEach((el, i) => el.classList.toggle("is-active", i === etapa));
    reguaBtns.forEach((btn, i) => {
      btn.classList.toggle("is-done", i < etapa);
      if (i === etapa) btn.setAttribute("aria-current", "step");
      else btn.removeAttribute("aria-current");
    });
  }
}

// ---------- Hero: os planos respondem ao ponteiro (só mouse, sem "menos movimento") ----------
// Soma ao movimento da rolagem: cada plano anda proporcional à distância (no CSS).
let pointer = { x: 0, y: 0, tx: 0, ty: 0, frame: 0 };
function easePointer() {
  pointer.x += (pointer.tx - pointer.x) * 0.08;
  pointer.y += (pointer.ty - pointer.y) * 0.08;
  hero.style.setProperty("--mx", pointer.x.toFixed(4));
  hero.style.setProperty("--my", pointer.y.toFixed(4));
  const settled = Math.abs(pointer.tx - pointer.x) < 0.001 && Math.abs(pointer.ty - pointer.y) < 0.001;
  pointer.frame = settled ? 0 : requestAnimationFrame(easePointer);
}
if (hero && scenesLive) {
  hero.addEventListener("pointermove", (event) => {
    if (!fineMQ.matches || event.pointerType !== "mouse") return;
    pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
    if (!pointer.frame) pointer.frame = requestAnimationFrame(easePointer);
  });
  hero.addEventListener("pointerleave", () => {
    pointer.tx = pointer.ty = 0;
    if (!pointer.frame) pointer.frame = requestAnimationFrame(easePointer);
  });
}

// ---------- Rolagem: véu do header e a obra ----------
// Um só ouvinte passivo, lido no próximo quadro (sem trabalho por evento de rolagem).
let scrollQueued = false;
function onScrollFrame() {
  scrollQueued = false;
  header?.toggleAttribute("data-scrolled", window.scrollY > 8);
  if (obraLive) drawObra();
}
window.addEventListener("scroll", () => {
  if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(onScrollFrame); }
}, { passive: true });
window.addEventListener("resize", () => requestAnimationFrame(onScrollFrame), { passive: true });
onScrollFrame();

// ---------- Posição dos indicadores ----------
function placeAll() {
  setActiveLink(activeLink);
}
document.fonts.ready.then(placeAll);
window.addEventListener("resize", placeAll, { passive: true });
placeAll();

window.__dfReady = true;
