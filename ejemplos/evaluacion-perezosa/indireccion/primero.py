class Nodo:
    """Un número, una operación con dos nodos, una llamada a `primero` o una indirección."""

    def __init__(self, que, *hijos):
        self.que, self.hijos = que, hijos

# region: reduce
def reduce(nodo, senala):
    """Calcula lo que vale `nodo` y lo deja escrito en él."""
    if nodo.que == "primero":
        uno, _ = nodo.hijos
        if senala:
            nodo.que, nodo.hijos = "está allí", (uno,)
        else:
            nodo.que, nodo.hijos = uno.que, uno.hijos
    if nodo.que == "está allí":
        return reduce(nodo.hijos[0], senala)
    if nodo.que == "*":
        a, b = (reduce(hijo, senala) for hijo in nodo.hijos)
        print(f"  se multiplica {a} por {b}")
        nodo.que, nodo.hijos = a * b, ()
    if nodo.que == "/":
        a, b = (reduce(hijo, senala) for hijo in nodo.hijos)
        nodo.que, nodo.hijos = a // b, ()
    return nodo.que
# endregion

# region: usos
for senala in (True, False):
    print("señalando la cuenta" if senala else "copiándola")
    cuenta = Nodo("*", Nodo(2), Nodo(8))
    raiz = Nodo("primero", cuenta, Nodo("/", Nodo(1), Nodo(0)))
    print("  la raíz vale", reduce(raiz, senala))
    print("  y la cuenta,", reduce(cuenta, senala))
# endregion
