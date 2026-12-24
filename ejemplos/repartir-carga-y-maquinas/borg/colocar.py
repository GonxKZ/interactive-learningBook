"""En qué máquina se pone cada tarea, y cuántas máquinas hacen falta."""

import random
import sys

CPU, MEMORIA = 32.0, 128.0       # lo que tiene cada máquina


# region: elige
def cabe(maquina, tarea):
    return maquina[0] >= tarea[0] and maquina[1] >= tarea[1]


def quedaria(maquina, tarea):
    """La parte libre de procesador y de memoria si se pusiera aquí."""
    return ((maquina[0] - tarea[0]) / CPU,
            (maquina[1] - tarea[1]) / MEMORIA)


PUNTOS = {
    "repartiendo": lambda libre: sum(libre),       # la más vacía
    "apretando": lambda libre: -sum(libre),        # la más llena
}


def coloca(maquinas, tarea, puntos):
    """Primero, las que valen. Después, la que más puntos tenga."""
    valen = [m for m in maquinas if cabe(m, tarea)]
    if not valen:
        return False
    mejor = max(valen, key=lambda m: puntos(quedaria(m, tarea)))
    mejor[0] -= tarea[0]
    mejor[1] -= tarea[1]
    return True
# endregion


def tareas(cuantas, azar):
    """Casi todas pequeñas. Unas piden más procesador y otras, memoria."""
    for _ in range(cuantas):
        cpu = min(16.0, azar.lognormvariate(-0.3, 1.0))
        yield cpu, min(64.0, cpu * azar.choice((1, 2, 12, 16)))


def grandes():
    print("200 máquinas a medio llenar, y después tareas de media máquina")
    print(f"{'':14}{'pequeñas':>9}{'grandes que caben':>19}")
    for nombre, puntos in PUNTOS.items():
        azar = random.Random(2015)
        maquinas = [[CPU, MEMORIA] for _ in range(200)]
        pequeñas = sum(coloca(maquinas, tarea, puntos)
                       for tarea in tareas(2200, azar))
        caben = 0
        while coloca(maquinas, (16.0, 64.0), puntos):
            caben += 1
        print(f"{nombre:14}{pequeñas:9}{caben:19}")


# region: compacta
def compacta(carga, puntos):
    """Quita máquinas hasta que la carga ya no cabe."""
    sobran, faltan = len(carga), 0
    while sobran - faltan > 1:
        prueba = (sobran + faltan) // 2
        maquinas = [[CPU, MEMORIA] for _ in range(prueba)]
        if all(coloca(maquinas, tarea, puntos) for tarea in carga):
            sobran = prueba
        else:
            faltan = prueba
    return sobran
# endregion


def redondea(cuanto, desde):
    """La siguiente potencia de dos, empezando en `desde`."""
    while desde < cuanto:
        desde *= 2
    return desde


def celdas():
    carga = list(tareas(800, random.Random(2015)))
    a_lo_grande = [(redondea(c, 0.5), redondea(m, 1.0)) for c, m in carga]
    justo = compacta(carga, PUNTOS["apretando"])
    print("máquinas que hacen falta para 800 tareas")
    for nombre, cual, puntos in (
        ("apretando", carga, "apretando"),
        ("repartiendo", carga, "repartiendo"),
        ("apretando, y en potencias de dos", a_lo_grande, "apretando"),
    ):
        hacen = compacta(cual, PUNTOS[puntos])
        print(f"{nombre:34}{hacen:4}{100 * (hacen / justo - 1):+6.0f} %")


if __name__ == "__main__":
    {"grandes": grandes, "celdas": celdas}[sys.argv[1]]()
