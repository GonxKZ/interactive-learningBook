"""python3 regla.py cuadra|cuadra-con-signo programa"""

import random
import sys

from busca import con_bordes, encoge
from contesta import contesta


# region: reglas
def cuadra(a, b, cociente, resto):
    return cociente * b + resto == a and abs(resto) < abs(b)


def cuadra_con_signo(a, b, cociente, resto):
    return cuadra(a, b, cociente, resto) and (resto == 0 or (resto < 0) == (a < 0))
# endregion


regla = {"cuadra": cuadra, "cuadra-con-signo": cuadra_con_signo}[sys.argv[1]]
programa = sys.argv[2]


def cumple(caso, cociente, resto):
    a, _, b = caso
    return cociente == "desbordamiento" or b == 0 or regla(a, b, int(cociente), int(resto))


def falla(caso):
    a, _, b = caso
    return not cumple(caso, *contesta([(a, "/", b), (a, "%", b)], programa))


azar = random.Random(1)
casos = [(con_bordes(azar), "/", con_bordes(azar)) for _ in range(100_000)]
cocientes = contesta(casos, programa)
restos = contesta([(a, "%", b) for a, _, b in casos], programa)
malo = next((c for c, q, r in zip(casos, cocientes, restos) if not cumple(c, q, r)), None)
if malo is None:
    print(f"{len(casos)} divisiones, y se cumple en todas")
else:
    a, _, b = encoge(malo, falla)
    print(f"no se cumple con {a} entre {b}. Da", *contesta([(a, "/", b)], programa), end="")
    print(" y sobran", *contesta([(a, "%", b)], programa))
