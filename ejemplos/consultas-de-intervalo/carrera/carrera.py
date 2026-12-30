"""Cuántos adelantamientos ha habido, como poco, en una carrera."""

import random


# region: cuenta
def adelantamientos(llegada):
    """Los dorsales según llegan. Salieron por orden, del 1 al n."""
    n, van = len(llegada), 0
    t = [0] * (n + 1)
    for ya, dorsal in enumerate(llegada):
        # Han llegado `ya`. ¿Cuántos tienen un dorsal menor?
        menores, k = 0, dorsal
        while k:
            menores += t[k]
            k &= k - 1
        van += ya - menores        # los demás salieron detrás de él
        k = dorsal
        while k <= n:
            t[k] += 1
            k += k & -k
    return van
# endregion


def de_dos_en_dos(llegada):
    return sum(a > b for i, a in enumerate(llegada)
               for b in llegada[i + 1:])


azar, bien = random.Random(9), 0
for _ in range(500):
    llegada = list(range(1, azar.randint(2, 40)))
    azar.shuffle(llegada)
    bien += adelantamientos(llegada) == de_dos_en_dos(llegada)
print("llegan 3 1 4 2 5:", adelantamientos([3, 1, 4, 2, 5]))
print("llegan 5 4 3 2 1:", adelantamientos([5, 4, 3, 2, 1]))
print(f"coincide con mirar cada pareja en {bien} de 500 carreras")

muchos = list(range(1, 100_001))
azar.shuffle(muchos)
print("con cien mil corredores,", adelantamientos(muchos),
      "de", 100_000 * 99_999 // 2, "parejas")
