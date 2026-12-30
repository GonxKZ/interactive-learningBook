"""Una etapa de SEDA con el controlador de hilos. Cada suceso espera 40 ms al disco."""

import sys
from collections import deque

TARDA = 40  # milisegundos
ULTIMO, PRIMERO = -1, 0


# region: etapa
class Etapa:
    def __init__(self, a_quien):
        self.a_quien = a_quien  # cuál de los parados coge el suceso
        self.cola, self.ocupados, self.parados = 0, deque(), [0]

    def avanza(self, ahora):
        """Los que acaban se ponen detrás de los parados, y alguno coge lo que haya."""
        while self.ocupados and self.ocupados[0] <= ahora:
            self.ocupados.popleft()
            self.parados.append(ahora)
        while self.cola and self.parados:
            self.cola -= 1
            self.parados.pop(self.a_quien)
            self.ocupados.append(ahora + TARDA)

    def hilos(self):
        return len(self.ocupados) + len(self.parados)
# endregion


# region: controla
def controla(etapa, ahora):
    """Cada dos segundos mira la cola. Los números son los del artículo."""
    if etapa.cola > 100 and etapa.hilos() < 20:
        etapa.parados.append(ahora)
    while etapa.hilos() > 1 and etapa.parados and ahora - etapa.parados[0] > 5000:
        etapa.parados.pop(0)
# endregion


por_segundo = int(sys.argv[1])
a_quien = PRIMERO if "por-turno" in sys.argv else ULTIMO
etapa, llegados = Etapa(a_quien), 0
print("segundo   hilos   en la cola")
for ahora in range(120_001):
    # La primera mitad con mucho trabajo, y el resto con la décima parte.
    ritmo = por_segundo if ahora < 60_000 else por_segundo / 10
    llegados += ritmo / 1000
    while llegados >= 1:
        etapa.cola += 1
        llegados -= 1
    etapa.avanza(ahora)
    if ahora % 2000 == 0:
        controla(etapa, ahora)
    if ahora in (0, 10_000, 20_000, 30_000, 40_000, 59_999, 80_000, 120_000):
        print(f"{round(ahora / 1000):>7} {etapa.hilos():>7} {etapa.cola:>12}")
