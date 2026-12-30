"""Un banco y tres órdenes, en todas las filas posibles."""

from itertools import permutations


# region: banco
def aplica(cuentas, orden):
    """Lo que hace el banco con una orden. No mira el reloj ni tira un
    dado, así que desde lo mismo siempre sale lo mismo."""
    que, *datos = orden
    if que == "ingresa":
        cuenta, euros = datos
        return cuentas | {cuenta: cuentas[cuenta] + euros}
    de, a, euros = datos
    if cuentas[de] < euros:
        return cuentas                      # no hay bastante
    return cuentas | {de: cuentas[de] - euros, a: cuentas[a] + euros}
# endregion


ORDENES = [("ingresa", "ana", 50), ("pasa", "ana", "bea", 100),
           ("pasa", "ana", "caro", 80)]


def final(ordenes):
    cuentas = {"ana": 100, "bea": 0, "caro": 0}
    for orden in ordenes:
        cuentas = aplica(cuentas, orden)
    return cuentas


for orden in permutations(range(3)):
    cuentas = final(ORDENES[n] for n in orden)
    fila = "  ".join(f"{quien} {euros:3}" for quien, euros in
                     cuentas.items())
    print(" ".join(str(n + 1) for n in orden), "  ", fila)
