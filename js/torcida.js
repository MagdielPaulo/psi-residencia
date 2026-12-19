/* Torcida do Magdiel: um bonequinho que aparece de vez em quando para apoiar,
   fala uma frase curta e some sozinho. Não aparece em simulado nem no modo foco,
   e pode ser desligado em Ajustes ("Torcida do Magdiel").
   Uso pelo app: Torcida.evento("acerto5") etc.; Torcida.config({ ativo, foco, animar, nome }). */
(function () {
  "use strict";

  /* ---------------------------------------------------------------- desenho (SVG) */
  const PELE = "#f2c4a2", PELE_S = "#dda283", CABELO = "#33241d", CABELO_L = "#6e5548",
        BARBA = "#3a2920", OCULOS = "#17161c", CAMISA = "#24232b", OLHO = "#3b2417";

  function desenho() {
    return `<svg class="tc-svg" viewBox="0 0 120 124" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="tcFade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${CABELO}"/><stop offset=".55" stop-color="${CABELO}"/><stop offset="1" stop-color="${CABELO_L}" stop-opacity=".55"/>
    </linearGradient>
    <clipPath id="tcRosto"><path d="M30 44 C30 22 44 12 60 12 C77 12 90 22 90 44 L90 70 C90 92 76 104 60 104 C44 104 30 92 30 70 Z"/></clipPath>
  </defs>
  <!-- camiseta e pescoço -->
  <path class="tc-corpo" d="M14 124 C16 106 32 98 46 96 L74 96 C88 98 104 106 106 124 Z" fill="${CAMISA}"/>
  <path d="M50 92 L70 92 L70 102 C66 106 54 106 50 102 Z" fill="${PELE_S}"/>
  <path d="M46 97 C52 104 68 104 74 97" fill="none" stroke="#3a3944" stroke-width="2.2" stroke-linecap="round"/>
  <!-- mão acenando (aparece no "oi") -->
  <g class="tc-mao">
    <path d="M100 86 C98 80 98 74 101 70 C102 68 105 68 105 71 L105 76 L106 66 C106 63 110 63 110 66 L110 75 L112 67 C112 64 116 64 116 67 L115 78 L118 72 C119 70 122 71 121 74 L117 88 C115 94 110 97 105 96 Z" fill="${PELE}" stroke="${PELE_S}" stroke-width="1.2" stroke-linejoin="round"/>
  </g>
  <g class="tc-cabeca">
    <!-- orelhas -->
    <ellipse cx="29" cy="60" rx="6.5" ry="9" fill="${PELE}" stroke="${PELE_S}" stroke-width="1.2"/>
    <ellipse cx="91" cy="60" rx="6.5" ry="9" fill="${PELE}" stroke="${PELE_S}" stroke-width="1.2"/>
    <path d="M28 56 C26 60 27 64 30 66" fill="none" stroke="${PELE_S}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M92 56 C94 60 93 64 90 66" fill="none" stroke="${PELE_S}" stroke-width="1.6" stroke-linecap="round"/>
    <!-- rosto -->
    <path d="M30 44 C30 22 44 12 60 12 C77 12 90 22 90 44 L90 70 C90 92 76 104 60 104 C44 104 30 92 30 70 Z" fill="${PELE}"/>
    <g clip-path="url(#tcRosto)">
      <!-- cabelo curto com degradê nas laterais -->
      <path d="M26 52 C24 22 40 8 60 8 C80 8 96 20 94 52 L90 52 C89 38 87 29 81 23 C72 26 48 26 39 23 C33 29 31 38 30 52 Z" fill="url(#tcFade)"/>
      <!-- barba cheia -->
      <path d="M28 62 C30 70 32 76 36 80 C40 76 44 74 50 74 C55 72 65 72 70 74 C76 74 80 76 84 80 C88 76 90 70 92 62 L94 108 L26 108 Z" fill="${BARBA}"/>
    </g>
    <!-- contorno do queixo dentro da barba -->
    <path d="M30 66 C32 90 46 103 60 103 C74 103 88 90 90 66" fill="none" stroke="${BARBA}" stroke-width="4"/>
    <!-- pele em volta da boca (a barba é aberta aqui, como no desenho da capa) -->
    <path d="M47 79 C49 75 71 75 73 79 C73 86 67 90 60 90 C53 90 47 86 47 79 Z" fill="${PELE}"/>
    <!-- bigode -->
    <path d="M44 79 C48 72 56 72 60 75 C64 72 72 72 76 79 C71 77 65 77 60 78 C55 77 49 77 44 79 Z" fill="${BARBA}"/>
    <!-- boca (troca conforme o humor) -->
    <path class="tc-boca tc-b-sorriso" d="M51 82 C55 86 65 86 69 82" fill="none" stroke="#7a3b2e" stroke-width="2.4" stroke-linecap="round"/>
    <path class="tc-boca tc-b-aberta" d="M50 81 C52 90 68 90 70 81 Z" fill="#7a2f2a" stroke="#5c211d" stroke-width="1.2" stroke-linejoin="round"/>
    <path class="tc-boca tc-b-calma" d="M53 83 C57 85 63 85 67 83" fill="none" stroke="#7a3b2e" stroke-width="2.2" stroke-linecap="round"/>
    <!-- cavanhaque abaixo da boca -->
    <path d="M54 88 C57 91 63 91 66 88 L65 97 C62 100 58 100 55 97 Z" fill="${BARBA}"/>
    <!-- bochechas -->
    <ellipse cx="41" cy="66" rx="5" ry="3" fill="#e98f86" opacity=".28"/>
    <ellipse cx="79" cy="66" rx="5" ry="3" fill="#e98f86" opacity=".28"/>
    <!-- nariz -->
    <path d="M58 60 C57 64 56 67 58 68 C60 69 63 68 63 66" fill="none" stroke="${PELE_S}" stroke-width="1.8" stroke-linecap="round"/>
    <!-- sobrancelhas -->
    <g class="tc-sobr">
      <path d="M36 41 C40 36 48 35 53 38 L52 42 C47 40 41 41 37 44 Z" fill="${CABELO}"/>
      <path d="M84 41 C80 36 72 35 67 38 L68 42 C73 40 79 41 83 44 Z" fill="${CABELO}"/>
    </g>
    <!-- olhos (piscam) -->
    <g class="tc-olhos">
      <ellipse cx="45" cy="52" rx="5.4" ry="6" fill="#fff"/>
      <ellipse cx="75" cy="52" rx="5.4" ry="6" fill="#fff"/>
      <circle class="tc-iris" cx="46" cy="53" r="3.6" fill="${OLHO}"/>
      <circle class="tc-iris" cx="76" cy="53" r="3.6" fill="${OLHO}"/>
      <circle cx="47.3" cy="51.5" r="1.2" fill="#fff"/>
      <circle cx="77.3" cy="51.5" r="1.2" fill="#fff"/>
    </g>
    <!-- óculos pretos retangulares -->
    <g fill="none" stroke="${OCULOS}" stroke-width="3.2" stroke-linejoin="round">
      <rect x="33" y="43" width="24" height="18" rx="5"/>
      <rect x="63" y="43" width="24" height="18" rx="5"/>
      <path d="M57 50 C59 48 61 48 63 50"/>
      <path d="M33 48 L28 46"/><path d="M87 48 L92 46"/>
    </g>
  </g>
  <!-- coração (comemoração) -->
  <path class="tc-cor" d="M60 10 C60 4 52 2 50 8 C48 2 40 4 40 10 C40 16 50 21 50 22 C50 21 60 16 60 10 Z" transform="translate(48 -4) scale(.7)" fill="#e2426b"/>
</svg>`;
  }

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
  const HUMOR = { oi: "oi", acerto5: "feliz", acerto10: "festa", erros3: "calmo", meta: "festa", fimBom: "festa",
                  fimOk: "feliz", simulado: "feliz", erros: "calmo", revisao: "feliz", pausa: "calmo" };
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
    el.innerHTML = `<button class="tc-fig" type="button" aria-label="Fechar mensagem de apoio">${desenho()}</button>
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
    e.dataset.humor = HUMOR[tipo] || "feliz";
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
    desenho,
  };
})();
