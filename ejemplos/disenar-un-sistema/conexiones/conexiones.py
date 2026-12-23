"""Un servidor con 500 conexiones, y quien sube fotos desde casa."""

import heapq
import random

CONEXIONES = 500
LEER = 0.05                  # segundos que está abierta para bajar una foto
SUBIR = 1.6                  # y para subir 2 MB por una línea de 10 Mb/s


# region: servidor
def servidor(leen, suben, segundos=60):
    """`leen` y `suben` son peticiones por segundo. Devuelve de cada cien
    lecturas y de cada cien subidas cuántas se encuentran todo ocupado."""
    azar = random.Random(500)
    acaban, llegan, fuera = [], [0, 0], [0, 0]
    ahora = 0.0
    while ahora < segundos:
        ahora += azar.expovariate(leen + suben)
        while acaban and acaban[0] <= ahora:
            heapq.heappop(acaban)
        sube = azar.random() < suben / (leen + suben)
        llegan[sube] += 1
        if len(acaban) == CONEXIONES:
            fuera[sube] += 1
        else:
            cuanto = SUBIR if sube else LEER
            heapq.heappush(acaban, ahora + azar.expovariate(1 / cuanto))
    return [100 * f / max(n, 1) for f, n in zip(fuera, llegan)]
# endregion


print("lecturas y subidas que se quedan fuera, con 2000 lecturas/s")
print(f"{'':22}{'un servidor para todo':>24}{'uno para cada cosa':>22}")
print(f"{'':22}{'leer':>14}{'subir':>10}{'leer':>14}{'subir':>8}")
for suben in 50, 200, 300, 400:
    leer, subir = servidor(2000, suben)
    solo_leer, _ = servidor(2000, 0)
    _, solo_subir = servidor(0, suben)
    print(f"{suben:4} subidas/s        {leer:12.1f} %{subir:8.1f} %"
          f"{solo_leer:12.1f} %{solo_subir:6.1f} %")
