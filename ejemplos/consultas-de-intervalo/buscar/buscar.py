"""En qué minuto se llega a una cantidad, con el programa de 1993 y con
el que lo corrigió en 1995."""

import random


def cambia(t, k, cuanto):
    while k < len(t):
        t[k] += cuanto
        k += k & -k


def arbol(a):
    """Un Fenwick con a[0], a[1]… en los sitios 1, 2…"""
    t = [0] * (len(a) + 1)
    for k, cuanto in enumerate(a, 1):
        cambia(t, k, cuanto)
    return t


# region: de-1993
def de_1993(t, busca):
    sitio, salto = 0, (len(t) - 1) // 2
    while salto:
        if busca >= t[sitio + salto]:
            sitio += salto
            busca -= t[sitio]
        salto //= 2
    return sitio
# endregion


# region: de-1995
def primero_que_llega(t, busca):
    """El primer sitio con el que lo acumulado ya es `busca` o más."""
    sitio, salto = 0, (len(t) - 1) // 2
    while salto:
        if t[sitio + salto] < busca:     # con esos todavía no llega
            sitio += salto
            busca -= t[sitio]
        salto //= 2
    return sitio + 1
# endregion


def mirando(a, busca):
    van = 0
    for k, cuanto in enumerate(a, 1):
        van += cuanto
        if van >= busca:
            return k


clientes = [0, 2, 0, 0, 1, 1, 0, 4, 4, 0, 0, 1, 0, 2, 3, 0]
t = arbol(clientes)
print("sitio     ", *(f"{k:2}" for k in range(1, 17)))
print("clientes  ", *(f"{c:2}" for c in clientes))
print("acumulados", *(f"{sum(clientes[:k]):2}" for k in range(1, 17)))
print("\n        mirando   de 1993   de 1995")
for busca in 2, 8, 12, 13:
    print(f"el {busca:2}.º {mirando(clientes, busca):7}"
          f"{de_1993(t, busca):10}{primero_que_llega(t, busca):10}")

azar = random.Random(4)
for nombre, posibles in (("sin ceros", (1, 2, 5)),
                         ("con ceros", (0, 0, 1, 2, 5))):
    bien = viejo = 0
    for _ in range(1000):
        a = [azar.choice(posibles) for _ in range(63)] + [1]
        k = azar.choice([k for k in range(1, 64) if a[k - 1]] or [64])
        t, busca = arbol(a), sum(a[:k])     # lo acumulado justo ahí
        bien += primero_que_llega(t, busca) == k
        viejo += de_1993(t, busca) == k
    print(f"\nmil pruebas {nombre}: el de 1993 acierta {viejo}"
          f" y el de 1995, {bien}", end="")
print()
