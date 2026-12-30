import random

class Nodo:
    __slots__ = ("izquierda", "clave", "derecha")
    creados = 0

    def __init__(self, izquierda, clave, derecha):
        self.izquierda, self.clave, self.derecha = izquierda, clave, derecha
        Nodo.creados += 1

# region: inserta
def inserta(arbol, clave):
    if arbol is None:
        return Nodo(None, clave, None)
    if clave < arbol.clave:
        return Nodo(inserta(arbol.izquierda, clave), arbol.clave, arbol.derecha)
    if clave > arbol.clave:
        return Nodo(arbol.izquierda, arbol.clave, inserta(arbol.derecha, clave))
    return arbol
# endregion

def nodos(arbol):
    if arbol is not None:
        yield id(arbol)
        yield from nodos(arbol.izquierda)
        yield from nodos(arbol.derecha)

def con(claves):
    arbol = None
    for clave in claves:
        arbol = inserta(arbol, clave)
    return arbol

viejo = con([8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15])
nuevo = inserta(viejo, 16)
a, b = set(nodos(viejo)), set(nodos(nuevo))
print(f"el viejo tiene {len(a)} nodos y el nuevo {len(b)}, y comparten {len(a & b)}")

for n in (1_000, 100_000):
    claves = list(range(n))
    random.Random(1).shuffle(claves)
    arbol = con(claves)
    Nodo.creados = 0
    for i in range(1000):
        inserta(arbol, i * n / 1000 + 0.5)
    print(f"con {n} claves barajadas, cada clave nueva crea {Nodo.creados / 1000:.1f} nodos")

arbol = con(range(900))
Nodo.creados = 0
inserta(arbol, 900)
print("con 900 claves en orden, la siguiente crea", Nodo.creados)
