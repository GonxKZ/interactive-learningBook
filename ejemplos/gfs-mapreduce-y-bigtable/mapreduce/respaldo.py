"""Lo que tarda un trabajo cuando unas pocas máquinas van lentas."""

import heapq
import random

MAQUINAS, MAPS, REDUCES = 1700, 15_000, 4000


# region: fase
def fase(tareas, rapidez, cerca):
    """Una fase entera. Cuando ya no quedan tareas por dar y faltan
    menos de `cerca` por terminar, quien acaba la suya repite otra.
    A las que se pararon antes no se las vuelve a llamar."""
    ahora, gasto = 0.0, 0.0
    pendientes = list(range(len(tareas)))
    a_medias = {}                      # tarea -> {máquina: cuándo empezó}
    sucesos = []

    def da(maquina):
        if pendientes:
            cual = pendientes.pop()
            a_medias[cual] = {}
        elif len(a_medias) <= cerca:   # la que lleve más rato, si la hay
            solas = [t for t in a_medias if len(a_medias[t]) == 1]
            if not solas:
                return
            cual = min(solas, key=lambda t: min(a_medias[t].values()))
        else:
            return
        a_medias[cual][maquina] = ahora
        tarda = tareas[cual] / rapidez[maquina]
        heapq.heappush(sucesos, (ahora + tarda, maquina, cual))

    for maquina in range(len(rapidez)):
        da(maquina)
    while a_medias:
        cuando, maquina, cual = heapq.heappop(sucesos)
        if maquina not in a_medias.get(cual, ()):
            continue                   # la otra copia acabó antes
        ahora = cuando
        ocupadas = a_medias.pop(cual)
        for una, desde in ocupadas.items():
            gasto += ahora - desde     # a la que pierde se la para
            da(una)
    return ahora, gasto
# endregion


def trabajo(veces, respaldo):
    azar = random.Random(44)
    rapidez = [1.0] * MAQUINAS
    for cual in azar.sample(range(MAQUINAS), 5):
        rapidez[cual] = 1 / veces
    maps = [azar.uniform(15, 25) for _ in range(MAPS)]
    reduces = [azar.uniform(150, 250) for _ in range(REDUCES)]
    uno, gasto_map = fase(maps, rapidez, 0.02 * MAPS * respaldo)
    otro, gasto_reduce = fase(reduces, rapidez, 0.02 * REDUCES * respaldo)
    return uno + otro, gasto_map + gasto_reduce


if __name__ == "__main__":
    print("1700 máquinas, y cinco van más despacio")
    print(f"{'cuántas veces':>14}{'sin respaldo':>14}"
          f"{'con respaldo':>14}{'se gasta':>10}")
    for veces in 1, 2, 3, 10, 30:
        sin, antes = trabajo(veces, False)
        con, despues = trabajo(veces, True)
        print(f"{veces:14}{sin:12.0f} s{con:12.0f} s"
              f"{100 * (despues / antes - 1):+8.1f} %")
