# Un árbol es None o una terna: lo que hay a la izquierda, el valor y lo que hay a la derecha.
arbol = (((None, 1, None), 2, (None, 3, None)), 4, (None, 5, None))

# region: a-mano
class EnOrden:
    def __init__(self, arbol):
        self.pila = []
        self.baja(arbol)

    def baja(self, arbol):
        while arbol is not None:
            self.pila.append(arbol)
            arbol = arbol[0]

    def __iter__(self):
        return self

    def __next__(self):
        if not self.pila:
            raise StopIteration
        _, valor, derecha = self.pila.pop()
        self.baja(derecha)
        return valor
# endregion

# region: generador
def en_orden(arbol):
    if arbol is not None:
        izquierda, valor, derecha = arbol
        yield from en_orden(izquierda)
        yield valor
        yield from en_orden(derecha)
# endregion

print("a mano:       ", list(EnOrden(arbol)))
print("con generador:", list(en_orden(arbol)))
