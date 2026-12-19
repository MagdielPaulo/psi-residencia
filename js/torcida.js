/* Torcida do Magdiel
   Um bichinho com os adesivos do Magdiel (img/torcida/*.webp) que mora num cantinho do site.
   Modos (Ajustes › Torcida do Magdiel):
     "sempre"   – fica por perto: no computador passeia embaixo do menu da esquerda; no celular
                  fica sentado em cima da barra de baixo. De vez em quando some e volta, troca de cara, acena.
                  Tocar nele: uma frase de resenha.
     "momentos" – só aparece nos momentos de apoio (acertos seguidos, meta, fim de sessão…) e some.
     "off"      – desligado.
   Nunca aparece em simulado nem no modo foco. Com "Reduzir animações", fica parado.
   O app chama: Torcida.config({ modo, foco, animar, nome }), Torcida.contexto({ simulado }),
                Torcida.evento(tipo, extra), Torcida.agora(tipo). */
(function () {
  "use strict";

  /* ---------------------------------------------------------------- adesivos */
  const PASTA = "img/torcida/";
  const ADESIVO = { oi: "oi", acerto5: "joinha", acerto10: "festa", erros3: "fone", meta: "festa", fimBom: "festa",
                    fimOk: "joinha", simulado: "notebook", erros: "apontando", revisao: "mensagem", pausa: "pensando" };
  const PARADO = ["joinha", "fone", "mensagem", "pensando"];      // caras de quando está só de boa
  const TODOS = ["oi", "joinha", "festa", "fone", "notebook", "apontando", "mensagem", "pensando"];
  const src = n => PASTA + n + ".webp";
  const qualquer = lista => lista[Math.floor(Math.random() * lista.length)];
  function precarrega() { TODOS.forEach(n => { const i = new Image(); i.src = src(n); }); }
  if (document.readyState === "complete") setTimeout(precarrega, 1200);
  else window.addEventListener("load", () => setTimeout(precarrega, 1200));

  /* ---------------------------------------------------------------- falas */
  const FALAS = {
    oi:        ["Bora, {n}! Tô aqui torcendo por você 💪", "Oi, amor! Um passo de cada vez hoje ❤️", "Chegou a futura residente! Bons estudos ✨"],
    acerto5:   ["Cinco seguidas! Tá voando 🚀", "Que sequência! Orgulho de você ❤️", "Arrasou! Continua assim 👏"],
    acerto10:  ["DEZ seguidas?! Essa vaga é sua 🏆", "Dez de dez, amor. Que fase! ✨"],
    erros3:    ["Errar faz parte, viu? Lê a explicação com calma 🤍", "Respira. Cada erro aqui é um acerto na prova 💪", "Tá tudo bem. Você tá aprendendo, e isso é o que conta ❤️"],
    meta:      ["Meta do dia batida! Que mulher! 🎉", "Meta cumprida! Agora pode descansar um pouquinho ❤️"],
    fimBom:    ["Mandou muito bem nessa! 🎉", "Que resultado! Tô muito orgulhoso ❤️"],
    fimOk:     ["Sessão concluída! Cada questão conta 💪", "Mais uma feita! Amanhã tem mais ✨"],
    simulado:  ["Simulado entregue! Isso é treino de prova de verdade 💪", "Terminou o simulado! Já tá no ritmo da prova ✨"],
    erros:     ["Revisar os erros é o que mais faz passar. Boa! 🤍", "Hora de transformar erro em acerto 💪"],
    revisao:   ["Revisão em dia = memória forte 🧠✨", "Bora revisar! Você tá construindo isso todo dia ❤️"],
    pausa:     ["Já foram {q} questões hoje. Bebe uma água 💧", "Tá rendendo! Que tal uma pausinha de 5 min? ☕"],
    olhando:   ["Tô de olho 👀", "Voltei! Pode continuar 😄", "Só passando pra ver 👀"],
    resenha:   ["Tô só olhando, pode continuar 👀", "Psiu… bebe água 💧", "Essa questão aí tá fácil pra você 😎",
                "Não liga pra mim não, tô só de resenha 😂", "Já disse hoje que tenho orgulho de você? ❤️",
                "Se errar, eu finjo que não vi 🙈", "Torcida organizada presente! 📣", "Futura residente mais braba do hospital 🩺",
                "Para de me cutucar e vai estudar 😂❤️", "Te amo, viu? Agora foco 😘"],
  };
  // intervalo mínimo entre falas automáticas; marcos importantes passam na frente
  const ESPERA = 90 * 1000, MARCOS = new Set(["meta", "acerto10", "fimBom", "simulado"]);
  const TAM = 108;  // tamanho dele no computador (px)

  let cfg = { modo: "sempre", foco: false, animar: true, nome: "" };
  let ctx = { simulado: false };
  let el = null, img = null, txt = null;
  let ultimo = 0, sorteio = {}, tFala = null, tPasso = null, tVolta = null, tAndar = null;
  let x = 0, estado = "fora", ultimaArea = "";   // fora | parado | escondido | falando

  const celular = () => !matchMedia("(min-width:901px)").matches;
  const visivelNaTela = () => cfg.modo !== "off" && !cfg.foco && !ctx.simulado && !document.hidden;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function escolhe(tipo) {
    const lista = FALAS[tipo]; if (!lista) return null;
    let i = Math.floor(Math.random() * lista.length);
    if (lista.length > 1 && i === sorteio[tipo]) i = (i + 1) % lista.length;   // não repete a última
    sorteio[tipo] = i;
    return lista[i];
  }

  /* ---------------------------------------------------------------- montagem */
  function monta() {
    if (el) return;
    el = document.createElement("div");
    el.className = "torcida";
    el.innerHTML = `<div class="tc-bolha" role="status" aria-live="polite"><span class="tc-txt"></span><button class="tc-x" type="button" aria-label="Fechar">×</button></div>
      <button class="tc-fig" type="button" aria-label="Magdiel. Toque pra ele falar"><img class="tc-img" alt="" width="96" height="96" decoding="async"></button>`;
    img = el.querySelector(".tc-img"); txt = el.querySelector(".tc-txt");
    img.src = src("oi");
    el.querySelector(".tc-fig").onclick = cutucou;
    el.querySelector(".tc-x").onclick = e => { e.stopPropagation(); calaBoca(); };
    document.body.appendChild(el);
    window.addEventListener("resize", () => { if (estado !== "fora") posiciona(true); });
    window.addEventListener("load", () => { if (estado !== "fora") posiciona(true); });
    document.addEventListener("visibilitychange", atualiza);
  }

  /* onde ele mora: computador = faixa embaixo do menu lateral; celular = beirada direita */
  function area() {
    const side = document.querySelector(".side");
    const r = side && side.getBoundingClientRect();
    if (!celular() && r && r.width > 120) return { esq: Math.max(8, r.left + 10), larg: Math.max(TAM + 10, r.width - 20) };
    return null;
  }

  /* celular: ele senta em cima da barra de baixo (ou da barra Anterior/Próxima, quando ela está grudada embaixo) */
  function chao() {
    if (!el) return;
    const nav = document.querySelector(".bottom");
    let topo = nav && nav.offsetHeight ? nav.getBoundingClientRect().top : innerHeight;
    const nq = document.querySelector(".navq");
    if (nq) { const r = nq.getBoundingClientRect(); if (r.height && r.bottom >= topo - 16 && r.top < topo) topo = r.top; }
    el.style.setProperty("--chao", Math.max(0, innerHeight - topo) + "px");
  }
  let rolando = false;
  window.addEventListener("scroll", () => {
    if (rolando || !el || !el.classList.contains("tc-cel")) return;
    rolando = true; requestAnimationFrame(() => { rolando = false; chao(); });
  }, { passive: true });

  function cara(nome) { if (nome && img && img.getAttribute("src") !== src(nome)) img.src = src(nome); }

  function posiciona(instantaneo) {
    const a = area();
    el.classList.toggle("tc-cel", !a);
    if (!a) { el.style.left = ""; chao(); return; }
    x = Math.min(Math.max(x, 0), Math.max(0, a.larg - TAM));
    if (instantaneo) el.classList.add("sem-trans");
    el.style.left = (a.esq + x) + "px";
    el.style.setProperty("--bx", (-x) + "px");          // o balão começa no início do menu, sem invadir o conteúdo
    el.style.setProperty("--bmax", Math.max(150, a.larg - 6) + "px");
    if (instantaneo) { void el.offsetWidth; el.classList.remove("sem-trans"); }
  }

  /* ---------------------------------------------------------------- estados */
  function aparece(comCara) {
    monta();
    cara(comCara || qualquer(PARADO));
    if (estado === "fora" || estado === "escondido") {
      const a = area();
      if (a && estado === "fora") x = rnd(0, Math.max(0, a.larg - TAM));
      posiciona(true);
      el.classList.remove("escondido");
      el.classList.add("on", "chegando");
      setTimeout(() => el && el.classList.remove("chegando"), 450);
      estado = "parado";
    }
  }

  function some(totalmente) {
    clearTimeout(tPasso); clearTimeout(tVolta); clearTimeout(tAndar); calaBoca(true);
    if (!el) return;
    el.classList.remove("andando");
    if (totalmente) { el.classList.remove("on", "escondido"); estado = "fora"; }
    else { el.classList.add("escondido"); estado = "escondido"; }
  }

  /* passeio: uma ação a cada 10–25 s, só no modo "sempre" */
  function agendaPasso() {
    clearTimeout(tPasso);
    if (cfg.modo !== "sempre" || !visivelNaTela()) return;
    tPasso = setTimeout(passo, rnd(7000, 16000));
  }
  function passo() {
    if (cfg.modo !== "sempre" || !visivelNaTela()) return;
    if (estado === "falando") { agendaPasso(); return; }
    const a = area(), sorte = Math.random();
    if (estado === "escondido") {                                   // volta espiando
      aparece("oi");
      if (Math.random() < .35) fala("olhando", null, "oi");
    } else if (sorte < .18) {                                         // some um pouco e depois volta
      some(false);
      tVolta = setTimeout(passo, rnd(40000, 110000));
      return;
    } else if (a && cfg.animar && sorte < .68) {                      // anda até outro ponto embaixo do menu
      const destino = rnd(0, Math.max(0, a.larg - TAM));
      el.style.setProperty("--lado", destino < x ? -1 : 1);
      const dur = Math.min(4.5, Math.max(1.2, Math.abs(destino - x) / 45));
      el.style.setProperty("--dur", dur + "s");
      el.classList.add("andando"); cara("joinha");
      x = destino; posiciona(false);
      clearTimeout(tAndar);
      tAndar = setTimeout(() => { if (!el) return; el.classList.remove("andando"); if (estado !== "falando") cara(qualquer(PARADO)); }, dur * 1000);
    } else if (sorte < .82) {                                         // acena
      cara("oi"); setTimeout(() => estado !== "falando" && cara(qualquer(PARADO)), 2200);
    } else {                                                          // só troca de cara
      cara(qualquer(PARADO));
    }
    agendaPasso();
  }

  /* ---------------------------------------------------------------- falas */
  function calaBoca(silencioso) {
    clearTimeout(tFala);
    if (!el || !el.classList.contains("fala")) return;
    el.classList.remove("fala", "festa");
    if (estado === "falando") estado = "parado";
    if (silencioso) return;
    if (cfg.modo === "momentos") setTimeout(() => { if (estado !== "falando") some(true); }, 250);
    else agendaPasso();
  }

  function fala(tipo, extra, comCara) {
    let t = escolhe(tipo); if (!t) return false;
    t = t.replace("{n}", cfg.nome || "amor").replace("{q}", extra && extra.q != null ? extra.q : "várias");
    aparece(comCara || ADESIVO[tipo] || null);
    if (el.classList.contains("andando")) {          // para onde está antes de falar
      clearTimeout(tAndar); el.classList.remove("andando");
      const a = area(); if (a) { x = el.getBoundingClientRect().left - a.esq; posiciona(true); }
    }
    if (comCara) cara(comCara); else if (ADESIVO[tipo]) cara(ADESIVO[tipo]);
    el.classList.toggle("festa", ADESIVO[tipo] === "festa");
    txt.textContent = t;
    el.classList.remove("fala"); void el.offsetWidth; el.classList.add("fala");
    estado = "falando";
    clearTimeout(tFala);
    tFala = setTimeout(() => calaBoca(), Math.min(7000, 3200 + t.length * 45));
    return true;
  }

  function cutucou() {
    if (el.classList.contains("fala")) { calaBoca(); return; }
    fala("resenha", null, qualquer(["festa", "joinha", "oi", "fone"]));
  }

  /* liga/desliga conforme modo, foco, simulado e aba visível */
  function atualiza() {
    if (!visivelNaTela()) { some(true); return; }
    monta();
    if (cfg.modo === "sempre") { if (estado === "fora") aparece(); agendaPasso(); }
    else if (cfg.modo === "momentos" && estado !== "falando") some(true);
  }

  window.Torcida = {
    config(c) {
      if (typeof c.modo === "boolean") c.modo = c.modo ? "sempre" : "off";
      Object.assign(cfg, c);
      if (el) el.classList.toggle("quieto", !cfg.animar);
      atualiza();
    },
    contexto(c) {
      const antes = ctx.simulado; Object.assign(ctx, c);
      if (antes !== ctx.simulado) { atualiza(); return; }
      // o menu lateral pode mudar de lugar/tamanho entre uma tela e outra: reposiciona se mudou
      const a = el && estado !== "fora" ? area() : null, chave = a ? a.esq + "|" + a.larg : "cel";
      if (el && estado !== "fora" && chave !== ultimaArea) posiciona(true);
      // a tela é redesenhada logo depois desta chamada: mede a barra de baixo depois disso
      if (el) requestAnimationFrame(() => { if (el.classList.contains("tc-cel")) chao(); });
      ultimaArea = chave;
    },
    /* momentos de apoio: devolve true se falou */
    evento(tipo, extra) {
      if (!visivelNaTela()) return false;
      if (!MARCOS.has(tipo) && Date.now() - ultimo < ESPERA) return false;
      ultimo = Date.now();
      return fala(tipo, extra);
    },
    /* fala na hora, sem esperar o intervalo (usado ao mudar a opção em Ajustes) */
    agora(tipo) { if (visivelNaTela()) fala(tipo); },
    esconde() { calaBoca(); },
  };
})();
