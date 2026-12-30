import random
import time

CUANTOS = 5_000_000


def mejor_tiempo(lista):
    tiempos = []
    for _ in range(5):
        antes = time.perf_counter()
        sum(lista)
        tiempos.append(time.perf_counter() - antes)
    return min(tiempos) * 1000


numeros = list(range(1000, 1000 + CUANTOS))
print(f"recién hecha      {mejor_tiempo(numeros):6.0f} ms")

random.seed(2026)
random.shuffle(numeros)
print(f"barajada          {mejor_tiempo(numeros):6.0f} ms")

numeros.sort()
print(f"vuelta a ordenar  {mejor_tiempo(numeros):6.0f} ms")
