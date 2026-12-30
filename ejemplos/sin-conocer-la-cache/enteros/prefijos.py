"""Un trie x-fast: una tabla hash por piso, con los principios de las
claves. Encontrar el más largo que esté es una búsqueda dicotómica."""
import bisect
import random

BITS = 32
random.seed(2026)
claves = sorted(random.sample(range(1 << BITS), 10_000))

# region: tablas
# tablas[p] tiene los principios de p bits, con la menor y la mayor de
# las claves que empiezan así.
tablas = [{} for _ in range(BITS + 1)]
for clave in claves:
    for p in range(BITS + 1):
        suyo = clave >> (BITS - p)
        menor, _ = tablas[p].get(suyo, (clave, clave))
        tablas[p][suyo] = (menor, clave)
detras_de = dict(zip(claves, claves[1:]))
# endregion


# region: siguiente
def siguiente(x):
    """La menor de las claves mayores que x, y cuántas tablas mira."""
    esta, no_esta, miradas = 0, BITS + 1, 0
    while no_esta - esta > 1:
        p = (esta + no_esta) // 2
        miradas += 1
        if x >> (BITS - p) in tablas[p]:
            esta = p
        else:
            no_esta = p
    if esta == BITS:
        return detras_de.get(x), miradas
    menor, mayor = tablas[esta][x >> (BITS - esta)]
    al_lado = x >> (BITS - esta - 1) & 1  # hacia dónde se iba x
    return (detras_de.get(mayor) if al_lado else menor), miradas
# endregion


peor = 0
for x in random.sample(range(1 << BITS), 20_000) + claves:
    sale, miradas = siguiente(x)
    donde = bisect.bisect_right(claves, x)
    assert sale == (claves[donde] if donde < len(claves) else None)
    peor = max(peor, miradas)
apuntes = sum(len(tabla) for tabla in tablas)
print(f"{len(claves)} claves de {BITS} bits")
print(f"tablas que se miran, como mucho: {peor} de {BITS + 1}")
print(f"apuntes en las tablas: {apuntes}, {apuntes / len(claves):.0f}"
      " por clave")
de_cada = claves[::BITS]
suyos = sum(len({c >> (BITS - p) for c in de_cada})
            for p in range(BITS + 1))
print(f"si solo entra una de cada {BITS}: {suyos},"
      f" {suyos / len(claves):.1f} por clave")
