"""Una noticia que cada segundo se le cuenta a otro cualquiera."""

from math import log, log2
from random import Random
from statistics import mean

azar = Random(2007)


# region: rondas
def rondas(miembros):
    saben, pasadas = {0}, 0
    while len(saben) < miembros:
        saben |= {(quien + azar.randrange(1, miembros)) % miembros
                  for quien in saben}
        pasadas += 1
    return pasadas
# endregion


print("miembros   de media   la más larga   log2 n + ln n")
for miembros, veces in (10, 1000), (100, 500), (1000, 100), (10_000, 10):
    todas = [rondas(miembros) for _ in range(veces)]
    print(f"{miembros:8}{mean(todas):11.1f}{max(todas):15}"
          f"{log2(miembros) + log(miembros):16.1f}")
