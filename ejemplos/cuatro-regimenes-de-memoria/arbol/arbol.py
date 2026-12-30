import sys


# region: arbol
class Nodo:
    __slots__ = ("izq", "der")

    def __init__(self, izq, der):
        self.izq = izq
        self.der = der


def crea(altura):
    if altura == 0:
        return Nodo(None, None)
    return Nodo(crea(altura - 1), crea(altura - 1))
# endregion


def cuenta(nodo):
    return 1 if nodo.izq is None else 1 + cuenta(nodo.izq) + cuenta(nodo.der)


# region: programa
altura = int(sys.argv[1]) if len(sys.argv) > 1 else 18
largo = crea(altura)
nodos = 0
for a in range(4, altura + 1, 2):
    for _ in range(1 << (altura - a + 4)):
        nodos += cuenta(crea(a))
print(nodos + cuenta(largo), "nodos")
# endregion
