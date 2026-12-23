"""Lee una gramática escrita como en el informe y cuenta de cuántas maneras sale de ella un texto."""

import re
import sys
from functools import cache


# region: leer
def lee(texto):
    reglas = {}
    for nombre, cuerpo in re.findall(r"<([^>]+)> ::= (.*?)(?=\n<[^>]+> ::=|\Z)", texto, re.S):
        opciones = [re.findall(r"<[^>]+>|[^\s<>|]+", opcion) for opcion in cuerpo.split("|")]
        reglas[f"<{nombre}>"] = opciones
    return reglas
# endregion


# region: contar
def maneras(reglas, simbolo, piezas):
    @cache
    def una(que, desde, hasta):
        """De cuántas maneras sale de `que` el trozo de texto que va de `desde` a `hasta`."""
        if que not in reglas:
            return int(hasta - desde == 1 and piezas[desde] == que)
        return sum(varias(tuple(opcion), desde, hasta) for opcion in reglas[que])

    @cache
    def varias(que, desde, hasta):
        if len(que) == 1:
            return una(que[0], desde, hasta)
        # Cada parte ocupa al menos una pieza, así que el primer corte deja sitio a las demás.
        cortes = range(desde + 1, hasta - len(que) + 2)
        return sum(una(que[0], desde, corte) * varias(que[1:], corte, hasta) for corte in cortes)

    return una(simbolo, 0, len(piezas)) if piezas else 0
# endregion


if __name__ == "__main__":
    archivo, simbolo, textos = sys.argv[1:]
    with open(archivo, encoding="utf-8") as gramatica, open(textos, encoding="utf-8") as lineas:
        reglas = lee(gramatica.read().strip())
        for texto in lineas.read().splitlines():
            # En las sentencias cada palabra es una pieza. En los números, cada carácter, y el ₁₀ es uno solo.
            piezas = texto.split() if " " in texto else re.findall("₁₀|.", texto)
            print(f"{maneras(reglas, simbolo, tuple(piezas))}  {texto}")
