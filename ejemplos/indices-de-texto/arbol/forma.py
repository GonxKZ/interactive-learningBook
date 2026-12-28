"""El árbol de sufijos, a partir del array y de lo que comparten los
vecinos."""

import random

from arbol import arbol_de_sufijos, dibuja


# region: monta
def arbol_desde(texto, sa, lcp):
    """`lcp[p]`, cuántas letras comparten los finales de los puestos
    p - 1 y p."""
    def monta(desde, hasta, escrito):
        """El trozo de rama y el nodo de los puestos `desde` a `hasta`,
        con las `escrito` primeras letras puestas ya más arriba."""
        principio = sa[desde] + escrito
        if hasta - desde == 1:
            return texto[principio:], sa[desde]
        juntos = min(lcp[desde + 1:hasta])
        cortes = [p for p in range(desde + 1, hasta) if lcp[p] == juntos]
        nodo = {}
        for a, b in zip([desde, *cortes], [*cortes, hasta]):
            rama, abajo = monta(a, b, juntos)
            nodo[rama[0]] = rama, abajo
        return texto[principio:sa[desde] + juntos], nodo

    return monta(0, len(sa), 0)[1]
# endregion


def comparten(a, b):
    n = 0
    while n < min(len(a), len(b)) and a[n] == b[n]:
        n += 1
    return n


def array_y_lcp(texto):
    sa = sorted(range(len(texto)), key=lambda i: texto[i:])
    return sa, [0] + [comparten(texto[i:], texto[j:])
                      for i, j in zip(sa, sa[1:])]


if __name__ == "__main__":
    sa, lcp = array_y_lcp("patata$")
    print("sa ", *sa)
    print("lcp", *lcp)
    dibuja(arbol_desde("patata$", sa, lcp))
    azar, iguales = random.Random(13), 0
    for _ in range(5000):
        texto = "".join(azar.choices("abc", k=azar.randrange(1, 40))) + "$"
        iguales += (arbol_desde(texto, *array_y_lcp(texto))
                    == arbol_de_sufijos(texto))
    print("de 5000 textos al azar, sale el mismo árbol en", iguales)
