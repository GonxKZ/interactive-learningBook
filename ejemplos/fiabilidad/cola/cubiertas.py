"""Preguntar a otra copia cuando la primera tarda más de lo normal."""

import random

SERVIDORES = 100
azar = random.Random(74)


# region: tarda
def tarda():
    """Milisegundos inventados: casi siempre unos 5, y a veces un atasco."""
    if azar.random() < 0.01:
        return azar.uniform(50, 1000)
    return azar.lognormvariate(1.6, 0.35)
# endregion


# region: cubierta
def cubierta(espera, atascada=False):
    """Lo que tarda una y si ha hecho falta preguntar a la segunda."""
    primera = tarda()
    if primera <= espera:
        return primera, 0
    # Si lo que atasca es la petición, la otra copia se atasca igual.
    segunda = primera if atascada else tarda()
    return min(primera, espera + segunda), 1
# endregion


def percentil(valores, cuanto):
    return sorted(valores)[int(len(valores) * cuanto)]


def prueba(nombre, espera, atascada=False, veces=5000):
    tiempos, de_mas = [], 0
    for _ in range(veces):
        suyas = [cubierta(espera, atascada) for _ in range(SERVIDORES)]
        tiempos.append(max(ms for ms, _ in suyas))
        de_mas += sum(segunda for _, segunda in suyas)
    print(f"{nombre:28}{percentil(tiempos, 0.5):8.0f}"
          f"{percentil(tiempos, 0.9):8.0f}{percentil(tiempos, 0.999):8.0f}"
          f"{100 * de_mas / (veces * SERVIDORES):9.1f} %")


print("milisegundos hasta tener las cien respuestas")
print(f"{'':28}{'mediana':>8}{'p 90':>8}{'p 99,9':>8}{'de más':>11}")
prueba("sin cubrir", float("inf"))
for espera in 20, 0, 10:
    prueba(f"otra copia a los {espera} ms", espera)
prueba("  y se atascan las dos", 10, atascada=True)
