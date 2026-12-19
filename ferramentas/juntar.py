"""Junta as provas de ferramentas/novas/*.json (e suas explicações em
ferramentas/explicacoes/<id>.json) aos arquivos do site, dados/questoes.js e
dados/explicacoes.js. Pode rodar quantas vezes quiser: prova que já está no
site é substituída, não duplicada. Prova marcada "pendente" (sem gabarito)
fica de fora.

uso (na pasta do projeto): python3 -I ferramentas/juntar.py
"""
import glob, json, os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DADOS = os.path.join(RAIZ, "dados")
FERR = os.path.join(RAIZ, "ferramentas")


def ler_js(nome):
    s = open(os.path.join(DADOS, nome), encoding="utf-8").read()
    return json.loads(s[s.index("{"): s.rstrip().rstrip(";").rindex("}") + 1])


def gravar_js(nome, var, obj):
    with open(os.path.join(DADOS, nome), "w", encoding="utf-8") as fh:
        fh.write(f"window.{var} = " + json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + ";\n")


# descrição do bloco EBSERH (agora com três bancas)
DESC_EB = ("Concursos da Empresa Brasileira de Serviços Hospitalares para psicólogo (FGV, IBFC e CEBRASPE), "
           "cada prova separada por ano e cargo. Só entram as questões de SUS e de conhecimentos específicos.")


def main():
    d = ler_js("questoes.js")
    x = ler_js("explicacoes.js")
    d["blocks"]["eb"]["desc"] = DESC_EB
    for f in sorted(glob.glob(os.path.join(FERR, "novas", "*.json"))):
        nova = json.load(open(f, encoding="utf-8"))
        ex, qs = nova["exam"], nova["questions"]
        eid = ex["id"]
        if ex.get("pendente") or any(q["answer"] == "?" for q in qs):
            print(f"{eid}: sem gabarito, fica de fora")
            continue
        ef = os.path.join(FERR, "explicacoes", eid + ".json")
        expl = json.load(open(ef, encoding="utf-8")) if os.path.exists(ef) else {}
        sem = [q["id"] for q in qs if q["id"] not in expl]
        if sem:
            print(f"{eid}: AVISO, {len(sem)} questões sem explicação: {sem[:5]}")
        # prova: substitui se já existe, senão entra depois das outras do mesmo bloco
        d["exams"] = [e for e in d["exams"] if e["id"] != eid]
        pos = max((i for i, e in enumerate(d["exams"]) if e["block"] == ex["block"]), default=len(d["exams"]) - 1) + 1
        d["exams"].insert(pos, ex)
        # questões: tira as antigas desta prova e põe as novas logo depois das do mesmo bloco
        d["questions"] = [q for q in d["questions"] if q["exam"] != eid]
        bloco = {e["id"] for e in d["exams"] if e["block"] == ex["block"]}
        pos = max((i for i, q in enumerate(d["questions"]) if q["exam"] in bloco), default=len(d["questions"]) - 1) + 1
        for q in qs:
            q = dict(q)
            q["topic"] = expl.get(q["id"], {}).get("t") or ("sus-leg" if q["area"] == "sus" else "outros")
            d["questions"].insert(pos, q); pos += 1
        for k in [k for k in x if k.startswith(eid + "-")]:
            del x[k]
        x.update(expl)
        print(f"{eid}: {len(qs)} questões, {len(expl)} explicações")
    gravar_js("questoes.js", "PSI_QUESTOES", d)
    gravar_js("explicacoes.js", "PSI_EXPLICACOES", x)
    print("total:", len(d["questions"]), "questões,", len(x), "explicações")


if __name__ == "__main__":
    main()
