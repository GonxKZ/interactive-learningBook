"""Una historia de Cluster. Se elige lo que se le pide a cada máquina y
cuándo llega cada mensaje, y lo que contestan sale del programa."""

import copy
import logging
import sys
from collections import deque

from arreglos import MiraElNumero
from cluster import (Acceptor, Leader, Network, Proposal, Propose,
                     Replica, Timer)

logging.disable(logging.CRITICAL)
GRUPO = "A", "B", "C"


class RedAMano(Network):
    """Guarda lo que sale de cada máquina hasta que le decimos. Lo que una
    se manda a sí misma llega enseguida, como en la red original."""

    def __init__(self):
        super().__init__(seed=0)
        self.fuera, self.dentro = [], deque()

    def send(self, sender, destinations, message):
        for a in sorted(destinations):
            sitio = self.dentro if a == sender.address else self.fuera
            sitio.append((sender.address, a, copy.deepcopy(message)))

    def set_timer(self, address, seconds, callback):
        return Timer(0, address, callback)      # nadie repite nada

    def llega(self, de, a, mensaje):
        self.nodes[a].receive(de, mensaje)
        while self.dentro:
            de, a, mensaje = self.dentro.popleft()
            self.nodes[a].receive(de, mensaje)


# region: historia
HISTORIA = """
pide A 1 uno;    Prepare A C 0; Promise C A 0; pide A 1 uno; pide A 2 dos
pide B 9 nueve;  Prepare B C 0; Promise C B 0
Accept A C 0;    Accepted C A 0
pide A 3 rojo;   Prepare A C 1
pide B 9 nueve;  Accept B C 0;  Accepted C B 1
pide B 3 azul;   Prepare B C 2; Promise C B 2
Accept A B 0 2;  Accepted B A 2 2
Promise C A 1
pide B 3 azul;   Accept B C 2;  Accepted C B 2
pide A 3 rojo;   Accept A C 3;  Accepted C A 3
"""
# endregion

red, lideres, replicas = RedAMano(), {}, {}
clase = MiraElNumero if "arreglado" in sys.argv else Leader
for nombre in GRUPO:
    nodo = red.new_node(nombre)
    Acceptor(nodo)
    lideres[nombre] = clase(nodo, GRUPO)
    replicas[nombre] = Replica(nodo, lambda total, x: (total, x), 0, 1, {},
                               GRUPO)


def numero(cual):
    return f"({cual.n}, {cual.leader})"


def entrega(tipo, de, a, n, slot=None):
    """El primero de esos que siga en camino."""
    for sobre in red.fuera:
        mensaje = sobre[2]
        if (sobre[:2] == (de, a) and type(mensaje).__name__ == tipo
                and mensaje.ballot_num.n == int(n)
                and slot in (None, str(getattr(mensaje, "slot", None)))):
            red.fuera.remove(sobre)
            red.llega(*sobre)
            return que_dice(mensaje)
    return "no se ha mandado"


def que_dice(mensaje):
    donde = f" en la {mensaje.slot}" if hasattr(mensaje, "slot") else ""
    return numero(mensaje.ballot_num) + donde


print("                                    A usa")
for paso in HISTORIA.replace("\n", ";").split(";"):
    if not paso.strip():
        continue
    que, *datos = paso.split()
    if que == "pide":
        quien, slot, valor = datos
        orden = Proposal(quien, 1, valor)
        red.llega(quien, quien, Propose(int(slot), orden))
        dice = f"a {quien} le piden «{valor}» en la {slot}"
    else:
        dice = f"{datos[0]} → {datos[1]}  {que} {entrega(que, *datos)}"
    suyo = lideres["A"]
    print(f"{dice:36}{numero(suyo.ballot_num)}"
          f"{' y manda' if suyo.active else ''}")

for nombre in "AB":
    orden = replicas[nombre].decisions.get(3)
    print(f"en la 3, {nombre} tiene {orden.input if orden else 'nada'}")
