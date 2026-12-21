"""Extrai o Banco Nacional de Questões (Senatran, v1.0) do PDF para JSON.

Uso: python3 extrair_bnq.py bnq.pdf questoes.json
Requer: poppler-utils (pdftotext)
"""
import json
import re
import subprocess
import sys

HEADER = "CNH do Brasil - Ministério dos Transportes - Secretaria Nacional de Trânsito"
MODULOS = {
    "Placas, Cores e Caminhos": 1,
    "Escolhas e Consequências": 2,
    "Na Direção da Segurança": 3,
    "Cuidar, Agir e Preservar": 4,
}
DIFIC = {"Fácil": "facil", "Intermediário": "intermediario", "Difícil": "dificil"}

Q_RE = re.compile(r"^● \((Fácil|Intermediário|Difícil)\)\s*(\d+)\.\s*(.*)$")
MOD_RE = re.compile(r"^MÓDULO (\d) - (.+)$")


def join(lines):
    txt = " ".join(l.strip() for l in lines if l.strip())
    txt = re.sub(r"\s+", " ", txt)
    return txt.replace(" ✓", "").replace("✓", "").strip()


def main(pdf, out):
    raw = subprocess.run(["pdftotext", pdf, "-"], capture_output=True, text=True, check=True).stdout
    lines = [l.rstrip() for l in raw.replace("\f", "\n").splitlines()]
    lines = [l for l in lines if l.strip() != HEADER]

    parte, modulo, modulo_nome = 1, None, None
    questoes, cur, campo = [], None, None

    def fechar():
        nonlocal cur
        if cur:
            q = {
                "id": cur["id"],
                "parte": cur["parte"],
                "modulo": cur["modulo"],
                "modulo_nome": cur["modulo_nome"],
                "numero": cur["numero"],
                "dificuldade": cur["dificuldade"],
                "enunciado": join(cur["enunciado"]),
                "placa": cur["placa"],
                "correta": join(cur["correta"]),
                "comentario": join(cur["comentario"]),
                "incorretas": [join(x) for x in cur["incorretas"]],
            }
            questoes.append(q)
        cur = None

    for l in lines:
        s = l.strip()
        if not s:
            continue
        if s.startswith("PARTE 2"):
            fechar(); parte = 2; continue
        if s.startswith("PARTE 1"):
            continue
        m = MOD_RE.match(s)
        if m:
            fechar(); modulo, modulo_nome = int(m.group(1)), m.group(2).strip(); continue
        m = Q_RE.match(s)
        if m:
            fechar()
            num = int(m.group(2))
            cur = {
                "id": f"p{parte}-m{modulo}-{num:03d}", "parte": parte, "modulo": modulo,
                "modulo_nome": modulo_nome, "numero": num, "dificuldade": DIFIC[m.group(1)],
                "enunciado": [m.group(3)], "placa": None, "correta": [], "comentario": [],
                "incorretas": [],
            }
            campo = "enunciado"; continue
        if cur is None:
            continue
        if s.startswith("Código da placa:"):
            cur["placa"] = s.split(":", 1)[1].strip() or None; campo = "placa"; continue
        if s.startswith("Alternativa correta:"):
            cur["correta"].append(s.split(":", 1)[1]); campo = "correta"; continue
        if s.startswith("Comentário:"):
            cur["comentario"].append(s.split(":", 1)[1]); campo = "comentario"; continue
        if s.startswith("Respostas incorretas"):
            campo = "incorretas"; continue
        if s.startswith("✗"):
            cur["incorretas"].append([s[1:]]); campo = "incorreta_item"; continue
        # continuação de linha
        if campo == "enunciado":
            cur["enunciado"].append(s)
        elif campo == "correta":
            cur["correta"].append(s)
        elif campo == "comentario":
            cur["comentario"].append(s)
        elif campo == "incorreta_item":
            cur["incorretas"][-1].append(s)
        elif campo == "placa":
            cur["enunciado"].append(s)  # improvável
    fechar()

    with open(out, "w", encoding="utf-8") as f:
        json.dump(questoes, f, ensure_ascii=False, indent=1)
    print(f"{len(questoes)} questões gravadas em {out}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
