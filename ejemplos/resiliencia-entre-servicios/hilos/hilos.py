"""Un frontal con mil hilos, y un cinco por ciento que no vuelve."""

import heapq
import random
import sys

HILOS = 1000
LLEGAN = 1000        # por segundo
TARDA = 0.1          # segundos


# region: frontal
def frontal(plazo, tope=HILOS, segundos=600):
    """Una de cada veinte toca la parte rota y no contesta nunca."""
    azar = random.Random(2016)
    sanas, rotas = [], []        # cuándo se libera cada hilo ocupado
    t, piden, salen = 0, 0, 0
    while t < segundos:
        t += azar.expovariate(LLEGAN)
        for hilos in sanas, rotas:
            while hilos and hilos[0] <= t:
                heapq.heappop(hilos)
        rota = azar.random() < 0.05
        hay = len(sanas) + len(rotas) < HILOS
        if rota and hay and len(rotas) < tope:
            heapq.heappush(rotas, t + plazo)     # hasta que venza
        if not rota and hay:
            heapq.heappush(sanas, t + TARDA)
        if not rota and t > segundos / 2:        # antes es el rodaje
            piden += 1
            salen += hay
    return 100 * salen / piden
# endregion


def plazos():
    print("plazo   hilos que harían falta   sanas que salen bien")
    for plazo in 100, 50, 20, 10, 1:
        faltan = LLEGAN * 0.05 * plazo + LLEGAN * 0.95 * TARDA
        print(f"{plazo:3} s {faltan:17.0f} {frontal(plazo):25.1f} %")


def mamparo():
    print("hilos que se puede quedar la parte rota   sanas que salen bien")
    for tope in 1000, 900, 250:
        print(f"{tope:20} {frontal(100, tope):36.1f} %")


{"plazos": plazos, "mamparo": mamparo}[sys.argv[1]]()
