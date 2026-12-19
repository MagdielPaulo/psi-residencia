# Psi Residência

Quiz de estudo para provas de **residência multiprofissional em Psicologia**, feito para funcionar offline, no navegador, em celular, tablet e computador.

## Como usar

**Online:** https://magdielpaulo.github.io/psi-residencia/ (abre no celular, tablet ou computador).

**Offline:** abra o `index.html` no navegador (Chrome, Edge ou Firefox). Não precisa de servidor nem de internet. As pastas `css`, `js`, `dados`, `img` e `fontes` precisam ficar junto do `index.html`.

O progresso fica salvo no próprio navegador (`localStorage`). Em **Ajustes › Cópia de segurança** dá para baixar e importar um `.json` com tudo.

## O que tem

- **1.207 questões** em 6 blocos, todas com gabarito oficial, dica, explicação e fonte:

  | Bloco | Questões |
  |---|---|
  | SES-PE (UPE/IAUPE, 2017–2025) | 530 |
  | SES-DF (IADES, 2024) | 200 |
  | Goiás (UFG / SES-GO) | 100 |
  | EBSERH (FGV 2025, IBFC 2019 a 2023, CEBRASPE 2018), separada por prova | 297 |
  | Rio de Janeiro (SMS-Rio / Pinel) | 60 |
  | Santa Catarina (Barra Velha) | 20 |

- Modos estudo e simulado cronometrado, treino misto, por tema e por assunto.
- **Explicações em partes:** ponto-chave, análise, por que não as outras, aviso de comando invertido (INCORRETA/EXCETO), palavras-chave e fundamento.
- **Caderno de erros** com o motivo do erro e **revisão espaçada** (1, 3, 7, 16 e 35 dias).
- **Resumos:**
  - mapas mentais de 15 temas;
  - flashcards com revisão espaçada (126 prontos, mais os das questões erradas e os cards próprios);
  - ranking do que mais cai.
- Anotações, favoritas, XP, níveis, conquistas e sequência de dias.
- **Torcida do Magdiel:** o Magdiel (em adesivos) mora num cantinho do site. No computador mora no pé do menu e passeia ali; no celular e no tablet fica sentado em cima da barra de baixo. De vez em quando some e volta, comemora os acertos e a meta, apoia depois de erros seguidos, e fala uma frase de resenha quando ela toca nele. Em Ajustes: *Sempre por perto*, *Só nos momentos* ou *Desligada*. Nunca aparece durante o simulado nem no modo foco.
- **Ajustes e acessibilidade:**
  - temas claro, sépia e escuro, e alto contraste;
  - fontes Inter, Atkinson Hyperlegible e Literata;
  - tamanho do texto, espaçamento e largura da coluna;
  - reduzir animações, modo foco e atalhos de teclado;
  - apagar dados com opção de desfazer.

## Estrutura

```
index.html            página do app (sem dependências externas)
css/app.css           estilos (temas, layout, animações)
js/app.js             lógica do app (navegação, quiz, revisão, resumos)
js/torcida.js         Torcida do Magdiel: frases, qual adesivo aparece e quando
img/torcida/          os 8 adesivos da Torcida (oi, joinha, festa, fone, pensando, apontando, mensagem, notebook)
css/torcida.css       estilo e animações da Torcida
dados/questoes.js     banco de questões (window.PSI_QUESTOES)
dados/explicacoes.js  dicas e explicações (window.PSI_EXPLICACOES)
dados/resumos.js      mapas mentais, flashcards e termos do ranking
img/                  figuras recortadas das provas
fontes/               fontes woff2 (SIL Open Font License) + licenças
ferramentas/          scripts que geraram os dados a partir dos PDFs
  parse.py            extrai questões e gabaritos dos textos das provas
  make_data.py        junta questões + explicações e gera dados/*.js
  ebserh_novas.py     lê as provas novas da EBSERH e grava ferramentas/novas/*.json
  juntar.py           acrescenta as provas de ferramentas/novas/ ao site
  novas/*.json        provas novas (as sem gabarito ficam marcadas como pendentes)
  figures.py          recorta as figuras das provas
  extract.py          texto dos PDFs com leitura em colunas
  ocr.py              OCR por coluna, para PDFs com fonte cifrada (EBSERH 2019 Neuro)
  manual.json         correções revisadas à mão
  explicacoes/*.json  explicações por caderno (fonte das explicações)
```

## Avisos sobre os gabaritos

- **EBSERH 2025 (FGV):** gabarito **definitivo** da FGV. Em relação ao preliminar mudaram as questões 21 (E → D) e 23 (D → E). A 21 tem aviso amarelo: pelo texto da questão a resposta seria E.
- **Barra Velha/SC:** o gabarito usado é o **preliminar**.
- **EBSERH 2019 (IBFC, Hospitalar e Neuropsicologia):** gabarito publicado pela IBFC na pasta do preliminar (arquivos IBFC_136 e IBFC_138). O site marca essas provas como “gabarito preliminar”.
- **EBSERH 2023 Neuropsicologia (IBFC):** gabarito oficial pós-recurso (IBFC_179), com a questão 58 anulada.
- **SES-PE 2025 e SES-PE 2023 (Atenção Básica e Saúde Coletiva):** gabaritos definitivos do site da UPE.
- **EBSERH HU-UNIFAP 2022:** entrou a prova de Psicologia Hospitalar, com o gabarito oficial pós-recurso.
- **EBSERH 2018 (CEBRASPE):** prova de certo/errado. Os itens aparecem com as opções C (certo) e E (errado), e no teclado as teclas C e E marcam a resposta.
- **EBSERH 2019 Neuropsicologia:** o PDF usa uma fonte cifrada, então o texto veio de OCR e foi revisado à mão contra as páginas da prova. As questões de SUS (21 a 25) são as mesmas da prova de Hospitalar do mesmo ano.
- **Gabaritos discutíveis ou provas com erro de impressão:** aparecem marcados na explicação de cada questão.

## Uso

Projeto de estudo pessoal, sem fins comerciais. As questões, gabaritos e figuras pertencem às respectivas bancas organizadoras.
