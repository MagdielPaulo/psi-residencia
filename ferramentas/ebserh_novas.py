"""Lê as provas novas da EBSERH (texto já extraído por extract.py) e grava
ferramentas/novas/<id>.json com enunciado, alternativas e gabarito.

uso: python3 -I ebserh_novas.py <pasta_com_os_txt> [<texto_do_gabarito_2022.json>]

<pasta_com_os_txt> tem os textos que extract.py gerou, um por prova, com o nome
do id (eb22h.txt, eb18h.txt...). O gabarito do HU-UNIFAP 2022 é o texto que o
Google Drive devolve para "gabaritos_oficiais.pdf" (JSON com fileContent).

Prova sem gabarito em GABARITOS é lida com "answer": "?" e "pendente": true,
e juntar.py não a publica. A eb19n usa no PDF uma fonte cifrada: gere o texto
dela com ferramentas/ocr.py (OCR por coluna) e ponha o .txt na mesma pasta.
"""
import json, os, re, sys

SRC = sys.argv[1]
GAB22 = sys.argv[2] if len(sys.argv) > 2 else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "novas")

EXAMS = {
    "eb22h": dict(title="Psicólogo – Psicologia Hospitalar (HU-UNIFAP)", short="Hospitalar · HU‑UNIFAP", year=2022, banca="IBFC", tipo="ibfc",
                  keysrc="Gabarito oficial pós-recurso – Concurso 01/2022, Edital 3 (pasta do Drive)",
                  keep=[(25, 26), (31, 60)], sus=[(25, 26)]),
    "eb18h": dict(title="Psicólogo – Área Hospitalar", short="Hospitalar", year=2018, banca="CEBRASPE", tipo="ce",
                  keysrc="Gabarito oficial definitivo – Cargo 45 (pasta do Drive)",
                  keep=[(41, 100)], sus=[(96, 100)]),
    "eb23n": dict(title="Psicólogo – Neuropsicologia", short="Neuropsicologia", year=2023, banca="IBFC", tipo="ibfc",
                  keysrc="Gabarito oficial pós-recurso – Concurso 01/2023, Edital 3 (IBFC_179)",
                  keep=[(21, 30), (41, 60)], sus=[(21, 30)]),
    "eb19h": dict(title="Psicólogo – Área Hospitalar (Nacional)", short="Hospitalar", year=2019, banca="IBFC", tipo="ibfc",
                  keysrc="Gabarito oficial publicado pela IBFC na pasta do preliminar – Concurso 01/2019, Edital 3 (IBFC_136)",
                  keep=[(21, 25), (31, 60)], sus=[(21, 25)], prelim=True),
    # o PDF desta prova usa uma fonte cifrada: o texto vem do OCR (ferramentas/ocr.py)
    "eb19n": dict(title="Psicólogo – Neuropsicologia (Nacional)", short="Neuropsicologia", year=2019, banca="IBFC", tipo="ibfc", ocr=True,
                  keysrc="Gabarito oficial publicado pela IBFC na pasta do preliminar – Concurso 01/2019, Edital 3 (IBFC_138)",
                  keep=[(21, 25), (31, 60)], sus=[(21, 25)], prelim=True),
}

# CEBRASPE 2018, cargo 45 (gabarito definitivo): itens 41 a 100
CE18 = ("C E C C C C C E C C C E C C E C E E E C "
        "C C C E E C C E E E C E C C E C E E C E "
        "E E C C E C E E C E E E C C C E C C E E").split()


def seq(primeira, letras):
    """Gabarito em sequência: seq(21, "CBEAD") -> {21: "C", 22: "B", ...}; "*" = anulada."""
    return {primeira + i: (None if a == "*" else a) for i, a in enumerate(letras.replace(" ", ""))}


GABARITOS = {
    "eb18h": {41 + i: ("A" if a == "C" else "B") for i, a in enumerate(CE18)},
    # IBFC_179, gabarito oficial pós-recurso (questão 58 anulada)
    "eb23n": seq(21, "CBEAD CAEDB") | seq(41, "EADCA ADADE BBCBA BC*EE"),
    # IBFC_136 e IBFC_138 (fs.ibfc.org.br, pasta gabarito_preliminar)
    "eb19h": seq(21, "ACBED") | seq(31, "BECAB CDEAD BCBBC BCBED BCEDE CABAB"),
    "eb19n": seq(21, "ACBED") | seq(31, "CDBDC DCEBA CBEDA CBEAD CBCEA DBBAD"),
}


def ibfc62_key(path):
    """Gabarito IBFC_62 (HU-UNIFAP 2022) a partir do texto do Drive."""
    t = json.load(open(path))["fileContent"]
    i = t.index("IBFC\\_62 - PSICÓLOGO")
    j = t.index("IBFC\\_63", i)
    toks = [x.strip() for x in t[i:j].split("\n") if x.strip()]
    key, nums = {}, []
    for x in toks:
        m = re.fullmatch(r"\*\*(\d{1,2})\*\*", x)
        if m:
            nums.append(int(m.group(1)))
            continue
        if re.fullmatch(r"[A-E]|\\\*", x) and nums:
            key[nums.pop(0)] = None if x == "\\*" else x
    return key


# questões iguais em duas provas (o bloco de SUS de 2019 é o mesmo para todos os cargos)
COPIAS = {"eb19n": ("eb19h", range(21, 26))}

# texto de apoio comum a mais de uma questão (transcrito da prova)
CASO_19N_38 = ("Leia o caso clínico fictício a seguir para responder às questões 38 e 39.\n"
               "“N.J.S., paciente do sexo feminino, 70 anos, casada, com curso superior completo, é encaminhada para "
               "avaliação neuropsicológica pelo clínico geral. Após consulta com o médico, que não formulou nenhum "
               "diagnóstico, este pediu uma avaliação neuropsicológica da paciente. N.J.S. apresenta queixa de esquecimento "
               "(não lembra onde guardou as coisas), falta de energia e desmotivação, bem como alterações no sono. O filho "
               "comparece com a mãe na anamnese, e relata que esta está mais irritada e perdeu o interesse em atividades "
               "nas quais costumava ter prazer em realizar.”")
JAMES_19N_58 = ("Leia o texto a seguir para responder às questões 58 e 59.\n"
                "Willian James (1842-1910) foi um célebre estudioso das questões filosóficas e psicológicas, e considerado "
                "um dos precursores da Psicologia Moderna. No trecho a seguir, o autor discorre acerca do que é a atenção.\n"
                "“Todos sabem o que é a atenção. É a ação de tomar posse realizada pelo espírito, de forma clara e vívida, "
                "de um entre outros vários objetos ou séries de pensamentos simultaneamente possíveis. Focalização, "
                "concentração da consciência são sua essência. Implica o afastamento de algumas coisas para ocupar-se "
                "efetivamente de outras (...)” (James, 1890/1952, p. 375 apud FERRAZ, KASTRUP, 2007, p. 63).")
CONTEXTOS = {"eb19n-038": CASO_19N_38, "eb19n-039": CASO_19N_38,
             "eb19n-058": JAMES_19N_58, "eb19n-059": JAMES_19N_58}

# enunciados que o OCR leu fora de ordem: texto completo transcrito da prova
ENUNCIADOS = {
    "eb19n-041": ("O filósofo Blaise Pascal é o autor da célebre frase: “O coração tem razões que a própria razão "
                  "desconhece”. A ciência dedica-se a pesquisar as complexas relações entre razão e emoção, no intuito de "
                  "explicar o comportamento e os processos de tomada de decisão no ser humano. Considerando os estudos em "
                  "neuropsicologia acerca deste tema, analise as afirmações a seguir.\n"
                  "I. Nos processos de tomada de decisão, as emoções surgem após a escolha, como sensação da consequência "
                  "desta, ativando os sistemas de recompensa (ganho/perda).\n"
                  "II. Os termos Funções Executivas Frias e Funções Executivas Quentes foram revistos, pois destacavam uma "
                  "dicotomia entre razão e emoção que a ciência busca superar.\n"
                  "III. A hipótese do marcador somático afirma que sinais emocionais permeiam os processos cognitivos "
                  "envolvidos na tomada de decisão.\n"
                  "IV. Processos de decisão afetivos ativam sistemas neuroanatômicos mais primitivos, como a área tegmental "
                  "ventral e suas conexões subcorticais (amígdala e estriado ventral) e corticais (córtices frontomedial, "
                  "orbitofrontal e insular).\n"
                  "Assinale a alternativa correta."),
    "eb19n-045": ("Ligue as afirmações aos termos correspondentes.\n"
                  "I. Área tempoparietal\nII. Córtex cerebral\nIII. Lobo límbico\nIV. Córtex pré-frontal\n"
                  "A. Localiza-se em torno das estruturas do diencéfalo e do tronco encefálico.\n"
                  "B. Relacionada à praxia, linguagem, atenção espacial, planejamento visuomotor e integração.\n"
                  "C. Camada de substância cinzenta que reveste o cérebro.\n"
                  "D. Coordena as Funções Executivas\n"
                  "Assinale a alternativa que contém a correlação correta."),
}
OPCOES = {
    "eb19n-045": ["I-B; II-C; III-A; IV-D", "I-D; II-A; III-B; IV-C", "I-B; II-A; III-C; IV-D",
                  "I-C; II-B; III-D; IV-A", "I-A; II-D; III-C; IV-B"],
}

# correções revisadas à mão (texto da prova que o PDF quebrou)
FIXES = {
    "eb19h-057": [("profiss}es", "profissões")],
    # o texto de apoio da questão seguinte grudou na última alternativa
    "eb19n-037": [("CORTE", "Leia o caso clínico fictício")],
    "eb19n-057": [("CORTE", "Leia o texto a seguir")],
    "eb19n-050": [("\nII. É importante", "\nIII. É importante")],
    "eb19n-040": [(".ghtml Sobre", ".ghtml\nSobre"), ("compreensão .(...)”. Trecho", "compreensão .(...)”.\nTrecho")],
    "eb19n-048": [("a seguir: Uma", "a seguir:\nUma"), ("neuropsicológica. Sobre", "neuropsicológica.\nSobre")],
    "eb19n-049": [("p. 84) Para", "p. 84)\nPara")],
    "eb19n-036": [("2002/04/01/circuitos-do-medo/. As", "2002/04/01/circuitos-do-medo/.\nAs")],
    "eb19n-042": [("conceito de Assinale", "conceito de _____.\nAssinale")],
    "eb19n-046": [("conceito de Assinale", "conceito de _____.\nAssinale"), ("p. 36) O texto", "p. 36)\nO texto")],
    "eb22h-050": [("questãoproblema", "questão-problema")],
    "eb22h-053": [("como\n“Ação”", "como “Ação”")],
}


# erros de leitura do texto bruto (OCR), corrigidos antes de separar as questões
TXT_FIXES = {
    "eb19n": [("97) Sobre a importância", "57) Sobre a importância")],
}


ROMANOS = {"|": "I", "Il": "II", "Ill": "III", "HI": "III", "|V": "IV", "Iv": "IV", "|I": "II", "II": "II"}
OCR_PALAVRAS = [("Sistema Unico", "Sistema Único"), ("Etica", "Ética"), ("intemação", "internação"),
                ("altemativa", "alternativa"), ("Ainteligência", "A inteligência"), ("Areabilitação", "A reabilitação"),
                ("aneuropsicologia possuiumaimportante", "a neuropsicologia possui uma importante"),
                ("Nateoria", "Na teoria"), ("0 Conselho", "O Conselho"), ("À cognição", "A cognição"),
                ("atentamento o trwcho", "atentamente o trecho"), ("Assinle", "Assinale"), ("iniciase", "inicia-se"),
                ("pré- -motor", "pré-motor"), ("bemhumorado", "bem-humorado"), ("Phineas-Cage", "Phineas Cage"),
                ("compreensaode", "compreensao-de"), ("estaestagnado", "esta-estagnado"), ("revistapesquisa fapesp", "revistapesquisa.fapesp"),
                ("https:// ", "https://"), ("C . Camada", "C. Camada")]


def limpa_ocr(s):
    """Erros típicos do OCR da eb19n: algarismos romanos, É sem acento, rodapés."""
    for a, b in OCR_PALAVRAS:
        s = s.replace(a, b)
    s = re.sub(r"(?<![\w|])(\|V|\|I|Iv|Ill|HI|Il|\|)(?=[\.,;-]|\s+e\s|\s+estão|\s+est|$)",
               lambda m: ROMANOS[m.group(1)], s)
    s = re.sub(r"(?<![\w])Ile(?= )", "II e", s)
    s = re.sub(r"(^|\n|[“\"]\s?|\.\s)E (?=(previsto|um|uma|importante|definida|a única|o medo|a ação|recomendada|orientado)\b)",
               r"\1É ", s)
    # rodapés que o OCR grudou no fim do texto
    s = re.sub(r"\s+((Cc|c)\s+)?138(\s+\d+)?(\s+IBFC(\s+138)?)?(\s+WWw\.pciconcursos\.com\.br)?\s*$", "", s)
    s = re.sub(r"\s+(\d\s+)?IBFC?\s*$", "", s)
    # itens I. II. III. IV. e o comando final em linhas próprias
    s = re.sub(r"(?<=\S) (?=(I|II|III|IV)\. [A-ZÁÉÍÓÚ])", "\n", s)
    if "\n" in s:
        s = re.sub(r"(?<=\S) (Assinale a alternativa)", r"\n\1", s)
    return s.strip()


def tidy(s, multiline):
    s = s.replace("³", "“").replace("´", "”")
    s = re.sub(r"\s*IBFC_\d+(\s+\d+)?\s*$", "", s)
    s = re.sub(r"(?<=[VF]) – (?=[VF]\b)", " - ", s)
    if multiline:   # comando final de questão com itens (I., II., ( )...) vai para a linha de baixo
        s = re.sub(r"(?<=\S) (Assinale a alternativa|Estão corretas as afirmativas)", r"\n\1", s)
    return s.strip()


def in_ranges(n, rs):
    return any(a <= n <= b for a, b in rs)


DROP = re.compile(r"^(<<<PAGE \d+>>>|IBFC_\d+|RASCUNHO|\d{1,2}|CESPE \| CEBRASPE.*|Espaço livre|LINGUA PORTUGUESA|"
                  r"LÍNGUA PORTUGUESA|RACIOC[ÍI]NIO LÓGICO|NOÇÕES DE INFORMÁTICA|HISTÓRIA E GEOGRAFIA DO AMAPÁ|"
                  r"LEGISLAÇÃO.*|CONHECIMENTOS ESPEC[ÍI]FICOS)$")


def join(lines):
    s = ""
    for l in lines:
        l = l.strip()
        if not s:
            s = l
        elif s.endswith("-") and re.match(r"[a-zà-ú]", l) and not re.search(r"\s-$", s):
            s = s[:-1] + l
        else:
            s += ("\n" if re.match(r"^(\(\s*\)|[IVX]+[\.\-–)]|\d\.\s|[a-e]\)|“|\")", l) else " ") + l
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\(\s+\)", "( )", s)
    return s.strip()


def separar_opcoes(lines):
    """'a) V, F d) F, V' (alternativas lado a lado) vira duas linhas."""
    out = []
    for l in lines:
        if re.match(r"^[a-e]\)", l):
            out += [p.strip() for p in re.split(r"\s+(?=[b-e]\)\s)", l)]
        else:
            out.append(l)
    return out


def parse_ibfc(lines, n=60):
    lines = separar_opcoes(lines)
    qs, cur, exp = {}, None, 1
    ctx, ctx_lines = None, None
    for l in lines:
        m = re.match(r"^(\d{1,2})\)\s+(.*)", l)
        if m and exp <= int(m.group(1)) <= exp + 2 and int(m.group(1)) <= n:
            cur = int(m.group(1)); exp = cur + 1
            qs[cur] = {"body": [m.group(2)], "opts": [], "seen": set()}
            continue
        if cur is None:
            continue
        m = re.match(r"^([a-e])\)\s*(.*)", l)
        q = qs[cur]
        if m and m.group(1) not in q["seen"]:
            q["seen"].add(m.group(1))
            q["opts"].append([m.group(1), m.group(2)])
        elif q["opts"]:
            q["opts"][-1].append(l)
        else:
            q["body"].append(l)
    out = {}
    for k, q in qs.items():
        opts = sorted(q["opts"], key=lambda o: o[0])
        out[k] = dict(stem=join(q["body"]), options=[join(o[1:]) for o in opts])
    return out


def parse_ce(lines):
    """CEBRASPE: itens 'NN texto'. No PDF o número costuma sair numa linha sozinha,
    depois da primeira linha do item. O comando do bloco ('julgue os itens...')
    e o caso clínico viram texto de apoio dos itens que vêm a seguir."""
    items, ctx_for, cur, exp = {}, {}, None, 41
    intro, pending = [], []          # pending: linhas lidas desde o último item
    def close_intro():
        nonlocal intro, pending
        txt = [l for l in pending]
        pending = []
        return txt
    for l in lines:
        m = re.match(r"^(\d{2,3})(?:\s+(.*))?$", l)
        if m and int(m.group(1)) == exp:
            first = []
            if m.group(2):
                first = [m.group(2)]
            elif pending:                 # número depois da 1ª linha do item
                first = [pending.pop()]
            elif cur is not None:
                first = [items[cur].pop()]
            if pending:                   # sobrou texto antes do item: é comando/caso novo
                intro = pending; pending = []
            cur = exp; exp += 1
            items[cur] = first
            ctx_for[cur] = intro
            continue
        if cur is None:
            pending.append(l); continue
        # depois de um item, uma frase com "julgue" ou um caso começa um bloco novo
        if pending or re.search(r"[Jj]ulgue|^Considerando|^Com referência|^Com relação|^Ainda com relação|^Joana", l):
            pending.append(l)
        else:
            items[cur].append(l)
    out = {}
    for k, v in items.items():
        out[k] = dict(stem=join(v), options=["Certo", "Errado"], context=join(ctx_for[k]) or None)
    return out


LIDAS = {}


def main():
    os.makedirs(OUT, exist_ok=True)
    if GAB22:
        GABARITOS["eb22h"] = ibfc62_key(GAB22)
    for eid, meta in EXAMS.items():
        f = os.path.join(SRC, eid + ".txt")
        if not os.path.exists(f):
            continue
        lines = [l.strip() for l in open(f, encoding="utf-8") if l.strip()]
        for a, b in TXT_FIXES.get(eid, []):
            assert any(a in l for l in lines), (eid, a)
            lines = [l.replace(a, b) for l in lines]
        if meta["tipo"] == "ce":
            lines = [l for l in lines if not re.match(r"^(<<<PAGE|CESPE \| CEBRASPE|CONHECIMENTOS ESPEC|Espaço livre)", l)]
            qs = parse_ce(lines)
        else:
            qs = parse_ibfc([l for l in lines if not DROP.match(l)])
        key = GABARITOS.get(eid, {})
        pend = not key
        questions = []
        for num in sorted(qs):
            if not in_ranges(num, meta["keep"]):
                continue
            q = qs[num]
            qid = f"{eid}-{num:03d}"
            stem, opts = tidy(q["stem"], "\n" in q["stem"]), [tidy(o, False) for o in q["options"]]
            if meta.get("ocr"):
                stem, opts = limpa_ocr(stem), [limpa_ocr(o) for o in opts]
            for a, b in FIXES.get(qid, []):
                if a == "CORTE":     # apaga do marcador até o fim
                    assert b in stem or any(b in o for o in opts), (qid, b)
                    stem, opts = stem.split(b)[0].strip(), [o.split(b)[0].strip() for o in opts]
                    continue
                assert a in stem or any(a in o for o in opts), (qid, a)
                stem, opts = stem.replace(a, b), [o.replace(a, b) for o in opts]
            stem = ENUNCIADOS.get(qid, stem)
            opts = OPCOES.get(qid, opts)
            q = dict(q, stem=stem, options=opts)
            ans = key.get(num, "?") if key else "?"
            questions.append(dict(id=f"{eid}-{num:03d}", exam=eid, num=num,
                                  area="sus" if in_ranges(num, meta["sus"]) else "psi",
                                  stem=q["stem"], options=q["options"],
                                  answer="NULA" if ans is None else ans, context=CONTEXTOS.get(qid) or q.get("context")))
        if eid in COPIAS:   # questões idênticas lidas de outra prova (texto melhor)
            orig, nums = COPIAS[eid]
            src = {q["num"]: q for q in LIDAS[orig]}
            for q in questions:
                if q["num"] in nums:
                    q["stem"], q["options"], q["context"] = src[q["num"]]["stem"], src[q["num"]]["options"], src[q["num"]]["context"]
        LIDAS[eid] = questions
        exp = sum(b - a + 1 for a, b in meta["keep"])
        if not questions:
            print(f"{eid}: não deu para ler o texto (eb19n: use ferramentas/ocr.py)")
            continue
        bad = [q["num"] for q in questions if len(q["options"]) not in (2, 4, 5)]
        print(f"{eid}: {len(questions)}/{exp} questões, gabarito {'PENDENTE' if pend else 'ok'}, alternativas estranhas: {bad}")
        exam = dict(id=eid, block="eb", title=meta["title"], year=meta["year"], banca=meta["banca"], keysrc=meta["keysrc"],
                    short=meta["short"], prelim=meta.get("prelim", False))
        if meta["tipo"] == "ce":
            exam["ce"] = True
        if pend:
            exam["pendente"] = True
        json.dump(dict(exam=exam, questions=questions), open(os.path.join(OUT, eid + ".json"), "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
