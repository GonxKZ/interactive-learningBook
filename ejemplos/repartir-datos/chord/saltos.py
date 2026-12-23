"""Cuántos nodos hay que visitar según los que haya en el anillo."""

from math import log2
from random import Random
from statistics import mean

from chord import Chord

azar = Random(2001)
print(" nodos   de media   el peor   log2 N   de uno en uno")
for nodos in 16, 256, 4096, 16384:
    anillo = Chord(32, azar.sample(range(2 ** 32), nodos))
    saltos = []
    for _ in range(5000):
        camino = anillo.busca(azar.randrange(2 ** 32),
                              desde=azar.choice(anillo.nodos))
        saltos.append(len(camino) - 1)
    print(f"{nodos:6}{mean(saltos):11.1f}{max(saltos):10}"
          f"{log2(nodos):9.0f}{nodos // 2:16}")
