"""El registro del foro, ordenado de tres maneras."""

import sys
from itertools import combinations

from historia import sucesos
from relojes import lamport, menor, ocurre_antes, vectores

# region: desfase
# Cada suceso dura 10 ms. El reloj de norte va 45 ms adelantado y el
# de sur, 20 atrasado. El de este va bien.
CADA, DESFASE = 10, {"norte": 45, "sur": -20, "este": 0}
# endregion

historia = sucesos()
horas = [i * CADA + DESFASE[m] for i, (m, _) in enumerate(historia)]
marcas, vector = lamport(historia), vectores(historia)


def di(indices, dato):
    for i in indices:
        maquina, que = historia[i]
        print(f"{dato(i):>8}  {maquina:6} {que}")


def hora():
    di(sorted(range(len(historia)), key=horas.__getitem__),
       lambda i: f"0,{horas[i] + 500:03} s")


def total():
    orden = sorted(range(len(historia)),
                   key=lambda i: (marcas[i], historia[i][0]))
    di(orden, marcas.__getitem__)


def tabla():
    print("  Lamport  vector     (norte, sur, este)")
    for i, (maquina, que) in enumerate(historia):
        print(f"{marcas[i]:9}  {str(vector[i]):9}  {maquina:6} {que}")


def concurrentes():
    antes = ocurre_antes(historia)
    for a, b in combinations(range(len(historia)), 2):
        if (a, b) not in antes:
            assert not menor(vector[a], vector[b])
            print(f"{marcas[a]} y {marcas[b]}   {vector[a]} y {vector[b]}"
                  f"   {historia[a][1]} / {historia[b][1]}")


{"hora": hora, "total": total, "tabla": tabla,
 "concurrentes": concurrentes}[sys.argv[1]]()
