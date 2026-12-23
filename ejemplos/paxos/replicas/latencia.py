"""De qué está hecho el tiempo de una orden. Los tiempos son inventados,
del tamaño de los que da el libro de SRE."""

from random import Random

azar = Random(23)
VECES = 20_000


def disco():
    """Entre uno y tres milisegundos, y uno de cada cien, treinta."""
    return 30 if azar.random() < 0.01 else azar.uniform(1, 3)


# region: fase
def fase(maquinas, ida_y_vuelta):
    """El líder pregunta a todas y sigue en cuanto contesta la mayoría.
    Cada una escribe en su disco antes de contestar, él también."""
    tiempos = [disco()]
    for _ in range(maquinas - 1):
        red = ida_y_vuelta * azar.uniform(1, 1.3)
        tiempos.append(red + disco())
    return sorted(tiempos)[maquinas // 2]
# endregion


def mide(titulo, maquinas, fases):
    print(f"{titulo:34}", end="")
    for ida_y_vuelta in 1, 45, 70:
        tiempos = sorted(sum(fase(maquinas, ida_y_vuelta)
                             for _ in range(fases)) for _ in range(VECES))
        mitad, casi_todas = tiempos[VECES // 2], tiempos[VECES * 99 // 100]
        print(f"{mitad:7.0f}{casi_todas:5.0f}", end="")
    print()


print("milisegundos: la mitad tarda         mismo     Estados"
      "   Nueva York")
print("menos, y 99 de cada 100             centro      Unidos   y Londres")
mide("una máquina sola", 1, 1)
mide("dos fases, tres máquinas", 3, 2)
mide("solo la segunda, tres máquinas", 3, 1)
mide("solo la segunda, cinco máquinas", 5, 1)
