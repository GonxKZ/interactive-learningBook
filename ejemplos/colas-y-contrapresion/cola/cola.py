"""Una cola con quien llega, quien espera y quien atiende. El tiempo va en segundos."""

import heapq
import random
from collections import Counter, deque


# region: simula
def simula(por_segundo, tarda, cuantos, manos=1, sitio=None, turno=deque.popleft, azar=None):
    """Dice cuánto ha estado dentro cada uno y durante cuánto tiempo ha habido 0, 1, 2… dentro."""
    azar = azar or random.Random(7)
    ahora, dentro, esperan, atendidos = 0.0, 0, deque(), []
    llegada = azar.expovariate(por_segundo)
    estancias, rato_con = [], Counter()
    while cuantos or atendidos:
        toca_salir = atendidos and (not cuantos or atendidos[0][0] <= llegada)
        antes, ahora = ahora, atendidos[0][0] if toca_salir else llegada
        rato_con[dentro] += ahora - antes
        if toca_salir:
            _, entro = heapq.heappop(atendidos)
            estancias.append(ahora - entro)
            dentro -= 1
        else:
            cuantos -= 1
            llegada += azar.expovariate(por_segundo)
            if sitio is None or dentro < sitio:
                esperan.append(ahora)
                dentro += 1
        while esperan and len(atendidos) < manos:
            heapq.heappush(atendidos, (ahora + azar.expovariate(1 / tarda), turno(esperan)))
    return estancias, rato_con
# endregion


# region: medias
def medias(estancias, rato_con):
    """Cuántos llegan por segundo, cuántos hay dentro y cuánto está cada uno."""
    total = sum(rato_con.values())
    dentro = sum(cuantos * rato for cuantos, rato in rato_con.items()) / total
    return len(estancias) / total, dentro, sum(estancias) / len(estancias)
# endregion
