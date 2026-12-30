"""Un servidor que se para dos segundos, y lo que tarda en reponerse."""

import heapq
import random
from collections import deque

LLEGAN = 80          # personas por segundo
TARDA = 0.010        # segundos por petición: puede con cien por segundo
PLAZO = 0.5          # lo que espera el cliente a que le contesten
PARADO = (10, 12)    # segundos en que el servidor no atiende


# region: clientes
def enseguida(intento, azar):
    return 0


def cada_vez_mas(intento, azar):
    """El tope se dobla, y dentro de él se elige al azar."""
    return azar.uniform(0, min(20, 0.5 * 2 ** intento))


class Presupuesto:
    """Cada petición nueva da una décima de ficha, y reintentar cuesta una."""

    def __init__(self):
        self.fichas = 10

    def nueva(self):
        self.fichas = min(10, self.fichas + 0.1)

    def hay(self):
        if self.fichas < 1:
            return False
        self.fichas -= 1
        return True
# endregion


# region: servidor
def simular(intentos, espera=enseguida, presupuesto=None, hace_falta=None,
            segundos=60):
    azar = random.Random(22)
    sucesos, cola = [], deque()      # lo que va a pasar, y lo que espera
    personas = [azar.uniform(0, segundos) for _ in range(LLEGAN * segundos)]
    for quien, cuando in enumerate(personas):
        heapq.heappush(sucesos, (cuando, quien, 1))
    libre_en, contestadas, enviadas = 0.0, set(), 0
    a_tiempo = [0] * (segundos // 10)
    while sucesos:
        t, quien, intento = heapq.heappop(sucesos)
        # El servidor hace todo lo que le da tiempo hasta este momento.
        while cola and max(libre_en, cola[0][0]) < t:
            llego, de_quien, n = cola.popleft()
            empieza = max(libre_en, llego)
            if PARADO[0] <= empieza < PARADO[1]:
                empieza = PARADO[1]
            queda = llego + PLAZO - empieza
            if hace_falta is not None and queda < hace_falta:
                continue                       # se tira sin atenderla
            libre_en = empieza + TARDA
            if libre_en <= llego + PLAZO:
                contestadas.add((de_quien, n))
                a_tiempo[min(int(llego // 10), 5)] += 1
        if intento < 0:                        # se le acaba el plazo
            n = -intento
            if (quien, n) in contestadas or n == intentos:
                continue
            if presupuesto and not presupuesto.hay():
                continue
            heapq.heappush(sucesos, (t + espera(n, azar), quien, n + 1))
            continue
        if intento == 1 and presupuesto:
            presupuesto.nueva()
        enviadas += 1
        cola.append((t, quien, intento))
        heapq.heappush(sucesos, (t + PLAZO, quien, -intento))
    return a_tiempo, enviadas
# endregion


CASOS = [
    ("un solo intento", dict(intentos=1)),
    ("cuatro, enseguida", dict(intentos=4)),
    ("cuatro, cada vez más tarde", dict(intentos=4, espera=cada_vez_mas)),
    ("cuatro, con presupuesto", dict(intentos=4, presupuesto=Presupuesto())),
    ("cuatro, tirando lo vencido", dict(intentos=4, hace_falta=0)),
    ("cuatro, y lo que no dé tiempo", dict(intentos=4, hace_falta=TARDA)),
]
print("contestadas a tiempo cada diez segundos, de unas 800")
print(f"{'desde el segundo':30}" + "".join(f"{s:5}" for s in range(0, 60, 10))
      + "  enviadas")
for nombre, como in CASOS:
    a_tiempo, enviadas = simular(**como)
    print(f"{nombre:30}" + "".join(f"{n:5}" for n in a_tiempo)
          + f"{enviadas:10}")
