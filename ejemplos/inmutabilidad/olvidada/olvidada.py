import random


class Nodo:
    vivos = creados = 0

    def __init__(self, izquierda, clave, valor, derecha):
        self.izquierda, self.derecha = izquierda, derecha
        self.clave, self.valor = clave, valor
        Nodo.vivos += 1
        Nodo.creados += 1

    def __del__(self):
        Nodo.vivos -= 1


def equilibrado(claves):
    if not claves:
        return None
    m = len(claves) // 2
    izquierda, derecha = equilibrado(claves[:m]), equilibrado(claves[m + 1:])
    return Nodo(izquierda, claves[m], "viejo", derecha)


def cambia(n, clave, valor):
    if clave < n.clave:
        return Nodo(cambia(n.izquierda, clave, valor), n.clave, n.valor, n.derecha)
    if clave > n.clave:
        return Nodo(n.izquierda, n.clave, n.valor, cambia(n.derecha, clave, valor))
    return Nodo(n.izquierda, clave, valor, n.derecha)


# region: olvida
actual = olvidada = equilibrado(list(range(1023)))
print("al empezar:", Nodo.vivos)

claves = list(range(1023))
random.Random(1).shuffle(claves)
for i, clave in enumerate(claves, 1):
    actual = cambia(actual, clave, "nuevo")
    if i in (1, 10, 100, 1023):
        print(f"cambiados {i}: {Nodo.vivos} vivos de {Nodo.creados} creados")

olvidada = None
print("sin la primera versión:", Nodo.vivos)
# endregion
