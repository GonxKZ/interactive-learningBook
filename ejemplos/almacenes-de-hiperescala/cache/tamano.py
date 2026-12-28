"""Cuánto se acierta según lo que quepa en la caché."""

import random
from collections import OrderedDict
from itertools import accumulate

CLAVES, PETICIONES = 20_000, 400_000
azar = random.Random(1)


# region: lru
def aciertos(piden, caben):
    """Al llenarse, se va la que lleva más tiempo sin que la pidan."""
    cache, bien = OrderedDict(), 0
    for clave in piden:
        if clave in cache:
            cache.move_to_end(clave)
            bien += 1
        else:
            cache[clave] = True
            if len(cache) > caben:
                cache.popitem(last=False)
    return 100 * bien / len(piden)
# endregion


# La segunda clave se pide la mitad que la primera, la tercera un tercio...
pesos = list(accumulate(1 / n for n in range(1, CLAVES + 1)))
unas_mas = azar.choices(range(CLAVES), cum_weights=pesos, k=PETICIONES)
todas_igual = azar.choices(range(CLAVES), k=PETICIONES)

print("de cada cien peticiones, las que acierta la caché")
print(f"{'cabe':>8}{'unas mucho más que otras':>28}{'todas igual':>16}")
for parte in 0.01, 0.05, 0.1, 0.2, 0.5:
    caben = int(CLAVES * parte)
    print(f"{parte:8.1%}{aciertos(unas_mas, caben):28.1f}"
          f"{aciertos(todas_igual, caben):16.1f}".replace("%", " %"))
