"""El Cluster de «500 Lines», con cinco máquinas y cientos de semillas."""

import functools
import heapq
import logging
from collections import defaultdict

from arreglos import (InsisteEnLaBuena, MiraElNumero, RepiteSiSePide,
                      SigueConLoQueHay)
from cluster import Bootstrap, Leader, Network, Replica, Requester, Seed

logging.disable(logging.CRITICAL)
NOMBRES = ["N0", "N1", "N2", "N3", "N4"]


class RedQueSeRepite(Network):
    """El original recorre conjuntos de textos, y Python cambia su orden
    cada vez que arranca. Ordenados, cada semilla da siempre lo mismo."""

    def send(self, sender, destinations, message):
        super().send(sender, sorted(destinations), message)


def suma(total, cuanto):
    return total + cuanto, total + cuanto


class Prueba:
    """Cinco miembros. Cada uno pide dos sumas, una detrás de otra."""

    def __init__(self, semilla, pierde, lider, replica):
        self.red = RedQueSeRepite(semilla)
        self.red.DROP_PROB = pierde
        self.hechas = 0
        entra = functools.partial(Bootstrap, leader_cls=lider,
                                  replica_cls=replica)
        self.nodos = [self.red.new_node(nombre) for nombre in NOMBRES]
        Seed(self.nodos[0], initial_state=0, peers=NOMBRES,
             execute_fn=suma, bootstrap_cls=entra)
        for nodo in self.nodos[1:]:
            entra(nodo, peers=NOMBRES, execute_fn=suma).start()
        for nodo in self.nodos:
            self.red.set_timer(None, 5, functools.partial(self.pide, nodo, 2))

    def pide(self, nodo, faltan):
        def contesta(_):
            self.hechas += 1
            self.pide(nodo, faltan - 1)
        if faltan:
            Requester(nodo, 1, contesta).start()

    # region: corre
    def corre(self, segundos=40):
        """Devuelve si han acabado las diez, y si en alguna posición hay
        dos réplicas con órdenes distintas."""
        cola = self.red.timers
        hasta = self.red.now + segundos
        while self.hechas < 10 and cola[0].expires <= hasta:
            suena = heapq.heappop(cola)
            self.red.now = max(self.red.now, suena.expires)
            if not suena.cancelled:
                suena.callback()
        decidido = defaultdict(set)
        for nodo in self.nodos:
            for papel in nodo.roles:
                if isinstance(papel, Replica):
                    for slot, orden in papel.decisions.items():
                        decidido[slot].add(orden)
        return self.hechas == 10, any(len(unas) > 1
                                      for unas in decidido.values())
    # endregion


VECES = 100
print("de 100 veces, cuántas acaban      sin pérdidas   pierde el 5 %"
      "   dos órdenes")
for titulo, lider, replica in (
        ("como está publicado", Leader, Replica),
        ("mira de qué número le hablan", MiraElNumero, Replica),
        ("y sigue con lo que hay", SigueConLoQueHay, Replica),
        ("y repite si se lo piden", RepiteSiSePide, Replica),
        ("e insiste en la buena", RepiteSiSePide, InsisteEnLaBuena)):
    acaban, distintas = [], 0
    for pierde in 0, 0.05:
        fin = [Prueba(semilla, pierde, lider, replica).corre()
               for semilla in range(VECES)]
        acaban.append(sum(todas for todas, _ in fin))
        distintas += sum(dos for _, dos in fin)
    print(f"{titulo:32}{acaban[0]:14}{acaban[1]:16}{distintas:14}")
