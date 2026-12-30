"""Una nota que se cambia en tres aparatos, y vale la última hora."""

from random import Random

CAMBIOS = 1000


# region: gana
def simular(adelanto, cada, tarda=20, semilla=7):
    """Cuántos cambios no están en la nota del final, ni debajo.

    `adelanto` es cuánto se puede ir el reloj de un aparato, en segundos;
    `cada`, lo que pasa entre dos cambios; `tarda`, lo que viajan."""
    azar = Random(semilla)
    reloj = [azar.uniform(-adelanto, adelanto) for _ in range(3)]
    nota = [(0.0, frozenset())] * 3        # la hora y sus cambios
    viajan, t = [], 0.0
    for n in range(CAMBIOS):
        t += azar.expovariate(1 / cada)
        for llega, cual, version in [v for v in viajan if v[0] <= t]:
            nota[cual] = max(nota[cual], version, key=lambda v: v[0])
        viajan = [v for v in viajan if v[0] > t]
        este = azar.randrange(3)
        version = (t + reloj[este], nota[este][1] | {n})
        if version[0] > nota[este][0]:
            nota[este] = version
        viajan += [(t + azar.uniform(0, tarda), otro, version)
                   for otro in range(3) if otro != este]
    final = max(nota + [v for _, _, v in viajan], key=lambda v: v[0])
    return CAMBIOS - len(final[1])
# endregion


print("de mil cambios, los que desaparecen")
print("relojes          uno cada 10 min   uno cada minuto   uno cada 10 s")
for adelanto, nombre in (0, "exactos"), (5, "a 5 s"), (120, "a 2 min"):
    fila = [
        sum(simular(adelanto, cada, semilla=s) for s in range(20)) / 20
        for cada in (600, 60, 10)
    ]
    print(f"{nombre:12}" + "".join(f"{n:18.0f}" for n in fila))
