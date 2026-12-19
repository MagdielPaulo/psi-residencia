/* Torcida do Magdiel: os adesivos do Magdiel aparecem de vez em quando para apoiar,
   fala uma frase curta e some sozinho. Não aparece em simulado nem no modo foco,
   e pode ser desligado em Ajustes ("Torcida do Magdiel").
   Uso pelo app: Torcida.evento("acerto5") etc.; Torcida.config({ ativo, foco, animar, nome }). */
(function () {
  "use strict";

  /* ---------------------------------------------------------------- adesivos (img/torcida/*.webp) */
  const PASTA = "img/torcida/";
  const ADESIVO = { oi: "oi", acerto5: "joinha", acerto10: "festa", erros3: "fone", meta: "festa", fimBom: "festa",
                    fimOk: "joinha", simulado: "notebook", erros: "apontando", revisao: "mensagem", pausa: "pensando" };
  const TODOS = ["oi", "joinha", "festa", "fone", "notebook", "apontando", "mensagem", "pensando"];
  // carrega os adesivos sem pressa, para aparecerem na hora certa
  function precarrega() { TODOS.forEach(n => { const i = new Image(); i.src = PASTA + n + ".webp"; }); }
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
  };
  // intervalo mínimo entre aparições; marcos importantes passam na frente
  const ESPERA = 90 * 1000, MARCOS = new Set(["meta", "acerto10", "fimBom", "simulado"]);

  let cfg = { ativo: true, foco: false, animar: true, nome: "" };
  let ultimo = 0, el = null, timer = null, sorteio = {};

  function escolhe(tipo) {
    const lista = FALAS[tipo]; if (!lista) return null;
    let i = Math.floor(Math.random() * lista.length);
    if (lista.length > 1 && i === sorteio[tipo]) i = (i + 1) % lista.length;   // não repete a última
    sorteio[tipo] = i;
    return lista[i];
  }

  function monta() {
    if (el) return el;
    el = document.createElement("div");
    el.className = "torcida";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.innerHTML = `<button class="tc-fig" type="button" aria-label="Fechar mensagem de apoio"><img class="tc-img" alt="" width="96" height="96" decoding="async"></button>
      <div class="tc-bolha"><span class="tc-txt"></span><button class="tc-x" type="button" aria-label="Fechar">×</button></div>`;
    el.querySelector(".tc-fig").onclick = esconde;
    el.querySelector(".tc-x").onclick = esconde;
    document.body.appendChild(el);
    return el;
  }

  function esconde() {
    clearTimeout(timer);
    if (!el || !el.classList.contains("on")) return;
    el.classList.remove("on");
    el.classList.add("saindo");
    setTimeout(() => el && el.classList.remove("saindo"), 260);
  }

  function mostra(tipo, extra) {
    let txt = escolhe(tipo); if (!txt) return false;
    txt = txt.replace("{n}", cfg.nome || "amor").replace("{q}", extra && extra.q != null ? extra.q : "várias");
    const e = monta();
    const festa = ADESIVO[tipo] === "festa";
    e.classList.toggle("festa", festa);
    e.querySelector(".tc-img").src = PASTA + (ADESIVO[tipo] || "joinha") + ".webp";
    e.querySelector(".tc-txt").textContent = txt;
    e.classList.remove("saindo", "on");
    void e.offsetWidth;            // reinicia a animação de entrada
    e.classList.add("on");
    clearTimeout(timer);
    timer = setTimeout(esconde, Math.min(7000, 3200 + txt.length * 45));
    ultimo = Date.now();
    return true;
  }

  window.Torcida = {
    config(c) { Object.assign(cfg, c); if (!cfg.ativo || cfg.foco) esconde(); },
    /* chamado pelo app nos momentos de apoio; devolve true se apareceu */
    evento(tipo, extra) {
      if (!cfg.ativo || cfg.foco) return false;
      if (!MARCOS.has(tipo) && Date.now() - ultimo < ESPERA) return false;
      return mostra(tipo, extra);
    },
    /* mostra na hora, sem esperar o intervalo (usado ao ligar a chave em Ajustes) */
    agora(tipo) { if (cfg.ativo) mostra(tipo); },
    esconde,
  };
})();
