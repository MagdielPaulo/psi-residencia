"""Lê as provas novas da EBSERH (texto já extraído por extract.py) e grava
ferramentas/novas/<id>.json com enunciado, alternativas e gabarito.

uso: python3 -I ebserh_novas.py <pasta_com_os_txt> [<texto_do_gabarito_2022.json>]

<pasta_com_os_txt> tem os textos que extract.py gerou, um por prova, com o nome
do id (eb22h.txt, eb18h.txt...). O gabarito do HU-UNIFAP 2022 é o texto que o
Google Drive devolve para "gabaritos_oficiais.pdf" (JSON com fileContent).

Provas sem gabarito na pasta (eb23n, eb19h) também são lidas, com
"answer": "?" e "pendente": true. juntar.py não publica prova pendente: basta
preencher o gabarito em GABARITOS abaixo e rodar de novo. A eb19n não sai
legível do PDF (fonte sem tabela de caracteres) e precisa ser transcrita.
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
    # sem gabarito ainda
    "eb23n": dict(title="Psicólogo – Neuropsicologia", short="Neuropsicologia", year=2023, banca="IBFC", tipo="ibfc",
                  keysrc="Gabarito oficial – Concurso 01/2023, Edital 3",
                  keep=[(21, 30), (41, 60)], sus=[(21, 30)]),
    "eb19h": dict(title="Psicólogo – Área Hospitalar (Nacional)", short="Hospitalar", year=2019, banca="IBFC", tipo="ibfc",
                  keysrc="Gabarito oficial – Concurso 01/2019, Edital 3",
                  keep=[(16, 20), (26, 60)], sus=[(16, 20)]),
    "eb19n": dict(title="Psicólogo – Neuropsicologia (Nacional)", short="Neuropsicologia", year=2019, banca="IBFC", tipo="ibfc",
                  keysrc="Gabarito oficial – Concurso 01/2019, Edital 3",
                  keep=[(16, 20), (26, 60)], sus=[(16, 20)]),
}

# CEBRASPE 2018, cargo 45 (gabarito definitivo): itens 41 a 100
CE18 = ("C E C C C C C E C C C E C C E C E E E C "
        "C C C E E C C E E E C E C C E C E E C E "
        "E E C C E C E E C E E E C C C E C C E E").split()
GABARITOS = {
    "eb18h": {41 + i: ("A" if a == "C" else "B") for i, a in enumerate(CE18)},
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


# correções revisadas à mão (texto da prova que o PDF quebrou)
FIXES = {
    "eb22h-050": [("questãoproblema", "questão-problema")],
    "eb22h-053": [("como\n“Ação”", "como “Ação”")],
}


def tidy(s, multiline):
    s = re.sub(r"\s*IBFC_\d+(\s+\d+)?\s*$", "", s)
    s = re.sub(r"(?<=[VF]) – (?=[VF]\b)", " - ", s)
    if multiline:   # comando final de questão com itens (I., II., ( )...) vai para a linha de baixo
        s = re.sub(r"(?<=[.:]) (Assinale a alternativa|Estão corretas as afirmativas)", r"\n\1", s)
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
            s += ("\n" if re.match(r"^(\(\s*\)|[IVX]+[\.\-–)]|\d\.|[a-e]\)|“|\")", l) else " ") + l
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\(\s+\)", "( )", s)
    return s.strip()


def parse_ibfc(lines, n=60):
    qs, cur, exp = {}, None, 1
    ctx, ctx_lines = None, None
    for l in lines:
        m = re.match(r"^(\d{1,2})\)\s+(.*)", l)
        if m and exp <= int(m.group(1)) <= exp + 2 and int(m.group(1)) <= n:
            cur = int(m.group(1)); exp = cur + 1
            qs[cur] = {"body": [m.group(2)], "opts": []}
            continue
        if cur is None:
            continue
        m = re.match(r"^([a-e])\)\s*(.*)", l)
        q = qs[cur]
        if m and ("abcde".index(m.group(1)) == len(q["opts"])):
            q["opts"].append([m.group(2)])
        elif q["opts"]:
            q["opts"][-1].append(l)
        else:
            q["body"].append(l)
    out = {}
    for k, q in qs.items():
        out[k] = dict(stem=join(q["body"]), options=[join(o) for o in q["opts"]])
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


def main():
    os.makedirs(OUT, exist_ok=True)
    if GAB22:
        GABARITOS["eb22h"] = ibfc62_key(GAB22)
    for eid, meta in EXAMS.items():
        f = os.path.join(SRC, eid + ".txt")
        if not os.path.exists(f):
            continue
        lines = [l.strip() for l in open(f, encoding="utf-8") if l.strip()]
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
            for a, b in FIXES.get(qid, []):
                assert a in stem or any(a in o for o in opts), (qid, a)
                stem, opts = stem.replace(a, b), [o.replace(a, b) for o in opts]
            q = dict(q, stem=stem, options=opts)
            ans = key.get(num, "?") if key else "?"
            questions.append(dict(id=f"{eid}-{num:03d}", exam=eid, num=num,
                                  area="sus" if in_ranges(num, meta["sus"]) else "psi",
                                  stem=q["stem"], options=q["options"],
                                  answer="NULA" if ans is None else ans, context=q.get("context")))
        exp = sum(b - a + 1 for a, b in meta["keep"])
        if not questions:   # eb19n: o PDF usa uma fonte sem tabela de caracteres e o texto sai embaralhado
            print(f"{eid}: não deu para ler o texto do PDF; precisa transcrever à mão")
            continue
        bad = [q["num"] for q in questions if len(q["options"]) not in (2, 4, 5)]
        print(f"{eid}: {len(questions)}/{exp} questões, gabarito {'PENDENTE' if pend else 'ok'}, alternativas estranhas: {bad}")
        exam = dict(id=eid, block="eb", title=meta["title"], year=meta["year"], banca=meta["banca"], keysrc=meta["keysrc"],
                    short=meta["short"], prelim=False)
        if meta["tipo"] == "ce":
            exam["ce"] = True
        if pend:
            exam["pendente"] = True
        json.dump(dict(exam=exam, questions=questions), open(os.path.join(OUT, eid + ".json"), "w"), ensure_ascii=False, indent=1)


main()
