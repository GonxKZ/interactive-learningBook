"""Leer y escribir expresiones S. Un átomo es un texto; un par, una tupla de dos; y () es NIL."""
import re

NIL = "NIL"

# region: leer
def lee(texto):
    fichas = re.findall(r"[()']|[^\s()']+", texto)

    def una():
        ficha = fichas.pop(0)
        if ficha == "'":
            return ("QUOTE", (una(), NIL))
        return resto() if ficha == "(" else ficha

    def resto():
        if fichas[0] == ")":
            fichas.pop(0)
            return NIL
        if fichas[0] == ".":
            fichas.pop(0)
            final = una()
            fichas.pop(0)
            return final
        return (una(), resto())

    return una()
# endregion

# region: escribir
def escribe(e):
    if isinstance(e, str):
        return e
    partes = []
    while not isinstance(e, str):
        partes.append(escribe(e[0]))
        e = e[1]
    if e != NIL:
        partes += [".", e]
    return "(" + " ".join(partes) + ")"
# endregion
