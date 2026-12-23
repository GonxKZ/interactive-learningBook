"""Una red de mentira, con su reloj. Lo que pasa en ella se puede elegir."""

from heapq import heappop, heappush
from itertools import count


class Red:
    def __init__(self, ida=1, pierde=(), repite=(), callada=False):
        self.ahora, self.ida, self.callada = 0, ida, callada
        self.pierde, self.repite = set(pierde), set(repite)
        self.sitios = {}  # quién está en cada dirección
        self.enviados = 0
        self.cola, self.orden = [], count()
        self.alarmas = {}

    # region: red
    def manda(self, de, a, paquete):
        self.enviados += 1
        perdido = self.enviados in self.pierde
        self.di(f"{de} → {a}  {paquete.clase.name.lower()} {paquete.numero}"
                + ", pide acuse" * paquete.pide_acuse
                + "   SE PIERDE" * perdido)
        for _ in range(0 if perdido else 1 + (self.enviados in self.repite)):
            self.dentro_de(self.ida, self.entrega, de, a, paquete)

    def entrega(self, de, a, paquete):
        if a in self.sitios:  # si no, la máquina está apagada
            self.sitios[a].recibe(paquete, de)
    # endregion

    def apaga(self, quien):
        """Ya no le llega nada, y lo que iba a hacer no lo hará."""
        self.sitios.pop(quien).se_apaga()

    def dentro_de(self, cuanto, hacer, *con):
        heappush(self.cola, (self.ahora + cuanto, next(self.orden),
                             hacer, con))

    def alarma(self, de_quien, cuanto, hacer=None):
        """Cada uno tiene una sola. Poner otra quita la que hubiera."""
        self.alarmas[de_quien] = turno = object()
        if cuanto is not None:
            self.dentro_de(cuanto, self.suena, de_quien, turno, hacer)

    def suena(self, de_quien, turno, hacer):
        if self.alarmas.get(de_quien) is turno:
            hacer()

    def paso(self):
        self.ahora, _, hacer, con = heappop(self.cola)
        hacer(*con)

    def espera(self, cuanto):
        """Deja pasar ese rato, con lo que tenga que ocurrir en él."""
        hasta = self.ahora + cuanto
        while self.cola and self.cola[0][0] <= hasta:
            self.paso()
        self.ahora = hasta

    def di(self, texto):
        if not self.callada:
            print(f"{self.ahora:7} ms  {texto}")
