"""Un líder, cinco réplicas y mil órdenes. La red pierde una de veinte."""

import sys
from heapq import heappop, heappush
from itertools import count
from random import Random

REPLICAS, ORDENES, MAYORIA = 5, 1000, 3
PIERDE = 0.05


class Grupo:
    def __init__(self, viaje, reenvio=20, crece=1, pregunta=False):
        self.azar, self.viaje = Random(39), viaje
        self.reenvio, self.crece = reenvio, crece
        self.cola, self.orden, self.ahora = [], count(), 0
        self.mensajes = 0
        self.votos = [set() for _ in range(ORDENES)]
        self.sabe = [{} for _ in range(REPLICAS)]
        self.aplicadas = [0] * REPLICAS
        for donde in range(ORDENES):
            self.dentro_de(donde, self.propone, donde, reenvio)
        if pregunta:
            for i in range(REPLICAS):
                self.dentro_de(50, self.pregunta, i)

    def dentro_de(self, cuanto, hacer, *con):
        heappush(self.cola, (self.ahora + cuanto, next(self.orden),
                             hacer, con))

    def manda(self, hacer, *con):
        self.mensajes += 1
        if self.azar.random() >= PIERDE:
            self.dentro_de(self.viaje(self.azar, self.ahora), hacer, *con)

    # region: lider
    def propone(self, donde, espera):
        """Manda la orden a quien falte, y si no hay mayoría insiste."""
        if len(self.votos[donde]) >= MAYORIA:
            return
        for i in {*range(REPLICAS)} - self.votos[donde]:
            self.manda(self.acepta, i, donde)
        self.dentro_de(espera, self.propone, donde, espera * self.crece)

    def acepta(self, i, donde):
        self.manda(self.aceptada, i, donde)

    def aceptada(self, i, donde):
        self.votos[donde].add(i)
        if len(self.votos[donde]) == MAYORIA:
            for j in range(REPLICAS):
                self.manda(self.decidida, j, donde)     # solo una vez
    # endregion

    # region: replica
    def decidida(self, i, donde):
        self.sabe[i][donde] = f"orden {donde}"
        while self.aplicadas[i] in self.sabe[i]:
            self.aplicadas[i] += 1      # en orden, y sin saltarse ninguna

    def pregunta(self, i):
        """Cada poco le pide a otra las primeras que le faltan."""
        otra = self.azar.choice([j for j in range(REPLICAS) if j != i])
        self.manda(self.contesta, otra, i, self.aplicadas[i])
        self.dentro_de(50, self.pregunta, i)

    def contesta(self, i, quien, desde):
        for donde in range(desde, desde + 100):
            if donde in self.sabe[i] and donde not in self.sabe[quien]:
                self.manda(self.decidida, quien, donde)
    # endregion

    def corre(self, hasta):
        while self.cola and self.cola[0][0] <= hasta:
            self.ahora, _, hacer, con = heappop(self.cola)
            hacer(*con)
        return self


def normal(azar, ahora):
    return azar.uniform(1, 5)


def atasco(azar, ahora):
    """Durante un segundo todo tarda cien veces más."""
    return azar.uniform(1, 5) * (100 if 200 < ahora < 1200 else 1)


if sys.argv[1:] == ["tormenta"]:
    for titulo, viaje in ("normal", normal), ("con atasco", atasco):
        for crece in 1, 2:
            grupo = Grupo(viaje, crece=crece).corre(20_000)
            espera = "cada 20 ms" if crece == 1 else "doblando"
            print(f"red {titulo:11} insiste {espera:11}"
                  f"{grupo.mensajes:7} mensajes")
else:
    for titulo, pregunta in (("oye las decisiones una vez", False),
                             ("además pregunta", True)):
        grupo = Grupo(normal, pregunta=pregunta).corre(3000)
        print(titulo)
        for i in range(REPLICAS):
            print(f"  réplica {i + 1}: sabe {len(grupo.sabe[i]):4}"
                  f" y ha aplicado {grupo.aplicadas[i]:4}")
