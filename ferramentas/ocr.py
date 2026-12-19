"""OCR por coluna de uma prova em duas colunas. uso: python3 -I ocr.py <pdf> <saida.txt>"""
import sys, subprocess, os, pymupdf
if len(sys.argv) != 3:
    sys.exit("uso: python ocr.py prova.pdf saida.txt  (precisa do tesseract com o idioma por)")
pdf, out = sys.argv[1], sys.argv[2]
tmp = os.path.join(os.path.dirname(out), "png"); os.makedirs(tmp, exist_ok=True)
doc = pymupdf.open(pdf)
chunks = []
for i, page in enumerate(doc):
    w, h = page.rect.width, page.rect.height
    parts = []
    for j, clip in enumerate([pymupdf.Rect(0, 0, w / 2, h), pymupdf.Rect(w / 2, 0, w, h)]):
        png = os.path.join(tmp, f"p{i+1:02d}{'LR'[j]}.png")
        page.get_pixmap(dpi=300, clip=clip).save(png)
        txt = subprocess.run(["tesseract", png, "-", "-l", "por", "--psm", "4"], capture_output=True, text=True).stdout
        parts.append(txt)
    chunks.append(f"\n<<<PAGE {i+1}>>>\n" + "\n".join(parts))
open(out, "w").write("".join(chunks))
print(len(doc), "páginas")
