import random
from math import comb
from statistics import mean, stdev


# region: poblaciones
def campana(azar):
    return azar.gauss(100, 5)


def con_tropiezos(azar):
    # Una de cada cien veces cuesta cincuenta veces más.
    return azar.gauss(100, 5) * (50 if azar.random() < 0.01 else 1)
# endregion


# region: intervalos
STUDENT = {6: 2.571, 30: 2.045, 100: 1.984, 1000: 1.962}


def de_la_media(x):
    margen = STUDENT[len(x)] * stdev(x) / len(x)**0.5
    return mean(x) - margen, mean(x) + margen


def quitar(n):
    # Cuántas se pueden quitar por cada lado con un riesgo del 5 %.
    fuera, riesgo = 0, 2 / 2**n
    while riesgo <= 0.05:
        fuera += 1
        riesgo += 2 * comb(n, fuera) / 2**n
    return fuera - 1


QUITAR = {n: quitar(n) for n in STUDENT}


def de_la_mediana(x):
    fuera = QUITAR[len(x)]
    return sorted(x)[fuera], sorted(x)[-1 - fuera]
# endregion


# region: aciertos
def aciertos(sacar, intervalo, verdad, n, azar):
    veces = 0
    for _ in range(2000):
        desde, hasta = intervalo([sacar(azar) for _ in range(n)])
        veces += desde <= verdad <= hasta
    return veces / 20


azar = random.Random(1)
print(f"{'medidas':26}" + "".join(f"{n:>7}" for n in STUDENT))
for nombre, sacar, intervalo, verdad in [
    ("media, en campana", campana, de_la_media, 100),
    ("media, con tropiezos", con_tropiezos, de_la_media, 149),
    ("mediana, en campana", campana, de_la_mediana, 100),
    ("mediana, con tropiezos", con_tropiezos, de_la_mediana, 100.06),
]:
    fila = [aciertos(sacar, intervalo, verdad, n, azar) for n in STUDENT]
    print(f"{nombre:26}" + "".join(f"{x:>5.0f} %" for x in fila))
# endregion
print("se quitan por cada lado   "
      + "".join(f"{QUITAR[n]:>7}" for n in STUDENT))
