"""El diario de la base va llegando a las copias, cada trozo a su aire."""

import random

COPIAS, HACEN_FALTA = 6, 4
GRUPOS = 3                   # cada uno guarda un trozo de la base
CIERRAN = {4: "Ana", 7: "Blas", 12: "Carla"}     # y quién ha confirmado
ULTIMO = 14
azar = random.Random(7)


# region: hasta
def hasta_donde(llegadas):
    """Hasta qué número está todo, y hasta cuál se puede contar."""
    completo = 0
    while len(llegadas.get(completo + 1, ())) >= HACEN_FALTA:
        completo += 1
    vale = max((n for n in CIERRAN if n <= completo), default=0)
    return completo, vale
# endregion


viajes = []
for numero in range(1, ULTIMO + 1):
    grupo = azar.randrange(GRUPOS)
    for copia in range(COPIAS):
        tarda = azar.expovariate(1 / 4)
        if (grupo, copia) != (1, 5):         # esta copia está caída
            viajes.append((numero + tarda, numero, copia))

# region: va
llegadas, antes = {}, (0, 0)
for cuando, numero, copia in sorted(viajes):
    llegadas.setdefault(numero, set()).add(copia)
    ahora = hasta_donde(llegadas)
    if ahora != antes:
        listos = sum(len(s) >= HACEN_FALTA for s in llegadas.values())
        saben = [quien for n, quien in CIERRAN.items()
                 if antes[1] < n <= ahora[1]]
        print(f"{cuando:5.1f} ms  en cuatro copias {listos:2}"
              f"  completo hasta {ahora[0]:2}"
              f"  vale hasta {ahora[1]:2}  {' '.join(saben)}".rstrip())
        antes = ahora
# endregion
