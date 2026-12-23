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


print("de cada cien, cuántas se quedan fuera, con 2000 lecturas/s")
print(f"{'':17}{'un servidor':^16}{'dos para todo':^18}"
      f"{'uno para cada cosa':^20}".rstrip())
print(f"{'':17}" + (f"{'leer':>7}{'subir':>7}    " * 3).rstrip())
for suben in 50, 200, 400, 600, 800:
    uno = servidor(2000, suben)
    dos = servidor(2000 / 2, suben / 2)      # a cada uno, la mitad de todo
    aparte = servidor(2000, 0)[0], servidor(0, suben)[1]
    print(f"{suben:4} subidas/s  "
          + "".join(f"{leer:7.1f}{subir:7.1f}    "
                    for leer, subir in (uno, dos, aparte)).rstrip())
