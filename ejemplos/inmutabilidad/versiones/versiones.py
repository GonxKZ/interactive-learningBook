class Nodo:
    vivos = 0

    def __init__(self, izquierda, clave, derecha):
        self.izquierda, self.clave, self.derecha = izquierda, clave, derecha
        Nodo.vivos += 1

    def __del__(self):
        Nodo.vivos -= 1

def equilibrado(claves):
    if not claves:
        return None
    m = len(claves) // 2
    return Nodo(equilibrado(claves[:m]), claves[m], equilibrado(claves[m + 1:]))

def inserta(arbol, clave):
    if arbol is None:
        return Nodo(None, clave, None)
    if clave < arbol.clave:
        return Nodo(inserta(arbol.izquierda, clave), arbol.clave, arbol.derecha)
    return Nodo(arbol.izquierda, arbol.clave, inserta(arbol.derecha, clave))

# region: versiones
primera = equilibrado(list(range(1023)))
print("una versión:", Nodo.vivos, "nodos")

versiones = [primera]
for i in range(100):
    versiones.append(inserta(primera, i * 10 + 0.5))
print("ciento una versiones:", Nodo.vivos, "nodos")

una = versiones[50]
del versiones, primera
print("solo una de las nuevas:", Nodo.vivos, "nodos")

del una
print("ninguna:", Nodo.vivos)
# endregion
