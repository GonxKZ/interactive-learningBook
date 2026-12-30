class Nodo:
    def __init__(self, izquierda, clave, derecha):
        self.izquierda, self.clave, self.derecha = izquierda, clave, derecha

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

comparados = 0

# region: nuevas
def nuevas(viejo, nuevo):
    """Las claves que se han insertado entre una versión y otra."""
    global comparados
    comparados += 1
    if viejo is nuevo:
        return
    if viejo is None:
        yield nuevo.clave
        yield from nuevas(None, nuevo.izquierda)
        yield from nuevas(None, nuevo.derecha)
    else:
        yield from nuevas(viejo.izquierda, nuevo.izquierda)
        yield from nuevas(viejo.derecha, nuevo.derecha)
# endregion

antes = equilibrado(list(range(100_000)))
ahora = antes
for clave in (12.5, 70_000.5, 70_000.7):
    ahora = inserta(ahora, clave)

print("nuevas:", *nuevas(antes, ahora))
print("comparaciones:", comparados)
