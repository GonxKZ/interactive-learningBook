"""El árbol de sufijos, metiendo los finales de uno en uno."""

import random
import sys
from string import ascii_lowercase

sys.setrecursionlimit(10_000)


# region: mete
def arbol_de_sufijos(texto):
    """Cada nodo es un diccionario. De la primera letra de cada rama, el
    trozo de texto que lleva escrito y el nodo al que va."""
    raiz = {}
    for i in range(len(texto)):
        nodo, resto = raiz, texto[i:]
        while resto[0] in nodo:
            rama, abajo = nodo[resto[0]]
            comun = 1
            while comun < len(rama) and rama[comun] == resto[comun]:
                comun += 1
            if comun < len(rama):          # se separan a media rama
                medio = {rama[comun]: (rama[comun:], abajo)}
                nodo[resto[0]] = rama[:comun], medio
                abajo = medio
            nodo, resto = abajo, resto[comun:]
        nodo[resto[0]] = resto, i          # una hoja, con su posición
    return raiz
# endregion


# region: busca
def busca(raiz, patron):
    """Dónde empieza cada aparición, sin mirar el texto."""
    nodo = raiz
    while patron:
        if isinstance(nodo, int) or patron[0] not in nodo:
            return []
        rama, nodo = nodo[patron[0]]
        if not (rama.startswith(patron) or patron.startswith(rama)):
            return []
        patron = patron[len(rama):]
    return sorted(hojas(nodo))


def hojas(nodo):
    if isinstance(nodo, int):
        return [nodo]
    return [h for _, abajo in nodo.values() for h in hojas(abajo)]
# endregion


def dibuja(nodo, hueco=""):
    if isinstance(nodo, int):
        return
    for letra in sorted(nodo):
        rama, abajo = nodo[letra]
        donde = f"   ← {abajo}" if isinstance(abajo, int) else ""
        print(f"{hueco}{rama}{donde}")
        dibuja(abajo, hueco + "    ")


def nodos(nodo):
    if isinstance(nodo, int):
        return 1
    return 1 + sum(nodos(abajo) for _, abajo in nodo.values())


if __name__ == "__main__":
    raiz = arbol_de_sufijos("patata$")
    dibuja(raiz)
    for patron in "ta", "ata", "tapa":
        print(f"«{patron}» está en", busca(raiz, patron) or "ningún sitio")

    azar = random.Random(1)
    print("\nnodos con 3000 letras")
    for que, letras in (("26 letras al azar", ascii_lowercase),
                        ("4 letras al azar", "ACGT"),
                        ("2 letras al azar", "ab"), ("todo aes", "a")):
        texto = "".join(azar.choices(letras, k=3000))
        cuantos = nodos(arbol_de_sufijos(texto + "$"))
        print(f"  {que:18}{cuantos:6}")
