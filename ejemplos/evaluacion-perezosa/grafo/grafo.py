class Nodo:
    """Un número, una operación con dos nodos o una llamada pendiente."""

    def __init__(self, que, *hijos):
        self.que, self.hijos = que, hijos

    def __str__(self):
        if isinstance(self.que, int):
            return str(self.que)
        if self.que == "cuadrado":
            return f"cuadrado({str(self.hijos[0]).strip('()')})"
        return f"({self.hijos[0]} {self.que} {self.hijos[1]})"

# region: reduce
def reduce(nodo, ve):
    """Reescribe `nodo` hasta que sea un número. No crea otro: cambia el que había."""
    while not isinstance(nodo.que, int):
        if nodo.que == "cuadrado":
            [x] = nodo.hijos
            nodo.que, nodo.hijos = "*", (x, x)
        else:
            a, b = nodo.hijos
            reduce(a, ve)
            reduce(b, ve)
            nodo.que = a.que * b.que if nodo.que == "*" else a.que + b.que
            nodo.hijos = ()
        ve()
# endregion

# region: usos
raiz = Nodo("cuadrado", Nodo("+", Nodo(3), Nodo(4)))
print(raiz)
reduce(raiz, lambda: print("->", raiz))

def pasos(veces):
    nodo = Nodo(1)
    for _ in range(veces):
        nodo = Nodo("cuadrado", nodo)
    cuantos = 0
    def uno_mas():
        nonlocal cuantos
        cuantos += 1
    reduce(nodo, uno_mas)
    return cuantos

def pasos_copiando(veces):
    return 0 if veces == 0 else 2 + 2 * pasos_copiando(veces - 1)

for veces in (3, 10, 20):
    print(f"{veces} cuadrados, uno dentro de otro: {pasos(veces)} pasos, y copiando {pasos_copiando(veces)}")
# endregion
