"""Floyd-Warshall apuntando también por dónde se va."""

import random

LEJOS = float("inf")


# region: siguiente
def floyd(n, carreteras):
    d = [[0 if i == j else LEJOS for j in range(n)] for i in range(n)]
    siguiente = [[None] * n for _ in range(n)]
    for i, j, largo in carreteras:
        if largo < d[i][j]:
            d[i][j], siguiente[i][j] = largo, j
    for k in range(n):
        for i in range(n):
            for j in range(n):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
                    siguiente[i][j] = siguiente[i][k]
    return d, siguiente


def camino(siguiente, i, j):
    if i != j and siguiente[i][j] is None:
        return None
    pasa = [i]
    while i != j:
        i = siguiente[i][j]
        pasa.append(i)
    return pasa
# endregion


def bellman_ford(n, carreteras, desde):
    d = [0 if i == desde else LEJOS for i in range(n)]
    for _ in range(n):
        for i, j, largo in carreteras:
            d[j] = min(d[j], d[i] + largo)
    return d


azar, bien, sin_camino = random.Random(5), 0, 0
for _ in range(200):
    n = 12
    # Se le suma y se le resta a cada pueblo una altura. Así hay
    # carreteras con largo negativo y ninguna vuelta que lo sea.
    alto = [azar.randrange(30) for _ in range(n)]
    carreteras = [(i, j, azar.randrange(1, 40) + alto[i] - alto[j])
                  for i, j in (azar.sample(range(n), 2)
                               for _ in range(26))]
    largo = {}
    for i, j, cuanto in carreteras:
        largo[i, j] = min(cuanto, largo.get((i, j), LEJOS))
    d, siguiente = floyd(n, carreteras)
    for i in range(n):
        buena = bellman_ford(n, carreteras, i)
        for j in range(n):
            pasa = camino(siguiente, i, j)
            if pasa is None:
                sin_camino += 1
                bien += buena[j] == LEJOS
            else:
                mide = sum(largo[a, b] for a, b in zip(pasa, pasa[1:]))
                bien += d[i][j] == buena[j] == mide
print(f"{200 * 12 * 12} parejas, {sin_camino} sin camino")
print(f"en {bien} coinciden la tabla, el camino y Bellman-Ford")
