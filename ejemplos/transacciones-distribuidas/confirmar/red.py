"""Una red simulada. Los mensajes tardan lo que la luz por una fibra."""
import heapq
from math import asin, cos, radians, sin, sqrt

CIUDADES = {"Madrid": (40.4, -3.7), "Bogotá": (4.7, -74.1),
            "Fráncfort": (50.1, 8.7), "Virginia": (39.0, -77.5)}
DISCO = 1.0                              # milisegundos hasta estar a salvo


def viaje(a, b):
    """Milisegundos entre dos ciudades, a 200 kilómetros cada uno."""
    la, oa = map(radians, CIUDADES[a])
    lb, ob = map(radians, CIUDADES[b])
    h = (sin((lb - la) / 2) ** 2
         + cos(la) * cos(lb) * sin((ob - oa) / 2) ** 2)
    return 2 * 6371 * asin(sqrt(h)) / 200


class Red:
    def __init__(self, tarda=viaje):
        self.ahora, self.cola, self.orden = 0.0, [], 0
        self.tarda, self.mensajes = tarda, 0
        self.apagadas, self.corte = {}, None

    def luego(self, espera, donde, que, *datos):
        """Dentro de un rato, si la máquina sigue encendida."""
        self.orden += 1
        heapq.heappush(self.cola, (self.ahora + espera, self.orden,
                                   donde, que, datos))

    def manda(self, de, a, que, *datos):
        if self.corte:                   # la red partida en dos
            cuando, lado = self.corte
            if self.ahora >= cuando and (de in lado) != (a in lado):
                return
        self.mensajes += de != a
        self.luego(self.tarda(de, a) if de != a else 0, a, que, *datos)

    def viva(self, donde):
        return self.ahora < self.apagadas.get(donde, float("inf"))

    def corre(self):
        while self.cola:
            self.ahora, _, donde, que, datos = heapq.heappop(self.cola)
            if self.viva(donde):
                que(*datos)
