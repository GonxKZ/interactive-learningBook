"""Todas las historias de tres máquinas y cinco sucesos."""

from itertools import combinations

from historia import MAQUINAS
from relojes import lamport, menor, ocurre_antes, vectores

SUCESOS = 5


def historias(hecha=(), volando=()):
    if len(hecha) == SUCESOS:
        yield hecha
        return
    for maquina in MAQUINAS:
        yield from historias((*hecha, (maquina, "local")), volando)
        for destino in MAQUINAS:
            if destino != maquina:
                sobre = f"m{len(hecha)}"
                yield from historias((*hecha, (maquina, ">" + sobre)),
                                     (*volando, (destino, sobre)))
    for destino, sobre in volando:
        quedan = tuple(v for v in volando if v[1] != sobre)
        yield from historias((*hecha, (destino, "<" + sobre)), quedan)


cuantas = pares = lamport_miente = lamport_falla = vector_falla = 0
for historia in historias():
    cuantas += 1
    L, V = lamport(historia), vectores(historia)
    antes = ocurre_antes(historia)
    for a, b in combinations(range(SUCESOS), 2):
        for x, y in ((a, b), (b, a)):
            pares += 1
            si = (x, y) in antes
            lamport_falla += si and not L[x] < L[y]
            lamport_miente += L[x] < L[y] and not si
            vector_falla += menor(V[x], V[y]) != si

print(f"{cuantas} historias y {pares} pares de sucesos")
print(f"a ocurre antes que b y su marca no es menor: {lamport_falla}")
print(f"la marca de a es menor y no ocurre antes:    {lamport_miente}")
print(f"los vectores se equivocan:                   {vector_falla}")
