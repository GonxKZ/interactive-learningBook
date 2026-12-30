"""Un servicio que vive de su caché, el día que arranca vacía."""

import random
from collections import deque
from itertools import accumulate

# region: supuestos
PIDEN = 2000                 # peticiones por segundo
AGUANTA = 400                # las que puede contestar la base de datos
PACIENCIA = 1.0              # segundos que espera quien pregunta
CADUCA = 60.0                # y lo que dura una entrada en la caché
CLAVES = 20_000
# endregion

PASO = 0.01
pesos = list(accumulate(1 / n for n in range(1, CLAVES + 1)))


# region: servicio
def servicio(tope, guarda_tarde, segundos, se_vacia):
    """De cada cien peticiones de cada segundo, cuántas se contestan a
    tiempo. En la cola de la base no caben más de `tope`."""
    azar = random.Random(2019)
    cache = {n: azar.uniform(0, CADUCA) for n in range(CLAVES)}
    cola, bien, van = deque(), [0] * segundos, [0] * segundos
    for paso in range(int(segundos / PASO)):
        ahora = paso * PASO
        if paso == se_vacia / PASO:
            cache.clear()
        for clave in azar.choices(range(CLAVES), cum_weights=pesos,
                                  k=int(PIDEN * PASO)):
            if cache.get(clave, 0) > ahora:
                bien[int(ahora)] += 1
                continue
            van[int(ahora)] += 1
            if len(cola) < tope:
                cola.append((ahora, clave))
        for _ in range(min(len(cola), int(AGUANTA * PASO))):
            llego, clave = cola.popleft()
            a_tiempo = ahora - llego < PACIENCIA
            bien[int(ahora)] += a_tiempo
            if a_tiempo or guarda_tarde:
                cache[clave] = ahora + CADUCA
    return [100 * n / PIDEN for n in bien], van, len(cola)
# endregion


SE_VACIA, SEGUNDOS = 300, 600
maneras = [("lo tira", float("inf"), False),
           ("lo guarda", float("inf"), True), ("con tope", 100, False)]
salen = [servicio(tope, guarda, SEGUNDOS, SE_VACIA)
         for _, tope, guarda in maneras]
print(f"antes, de {PIDEN} peticiones por segundo pasan a la base"
      f" {sum(salen[0][1][240:300]) // 60}")
print("se contestan a tiempo, de cada cien")
print(f"{'':20}" + "".join(f"{nombre:>10}" for nombre, _, _ in maneras))
for cuando in 299, 300, 301, 310, 350, 370, 400, 599:
    nombre = f"{cuando - SE_VACIA:+4} s" if cuando >= 300 else "antes"
    print(f"{nombre:20}"
          + "".join(f"{bien[cuando]:10.0f}" for bien, _, _ in salen))
print(f"{'esperan en la base':20}"
      + "".join(f"{cola:10,}".replace(",", " ") for _, _, cola in salen))
