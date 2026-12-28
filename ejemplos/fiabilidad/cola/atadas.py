"""La misma lectura en la cola de dos discos, y el que empieza avisa."""

import heapq
import random

DISCOS = 30
LECTURA = 10.0           # milisegundos de media que ocupa una lectura
AVISO = 0.5              # lo que tarda un mensaje de un servidor a otro


class Disco:
    def __init__(self):
        self.cola, self.leyendo = [], False


def simular(manera, uso, lecturas=30_000):
    azar = random.Random(11)
    discos = [Disco() for _ in range(DISCOS)]
    sucesos, puestos = [], 0
    salio, tiempos, anuladas, trabajo = {}, {}, set(), 0.0

    def apunta(cuando, que, *datos):
        nonlocal puestos
        puestos += 1                     # deshace los empates de hora
        heapq.heappush(sucesos, (cuando, puestos, que, datos))

    hora = 0.0
    for lectura in range(lecturas):
        hora += azar.expovariate(uso * DISCOS / LECTURA)
        salio[lectura] = hora
        uno, otro = azar.sample(discos, 2)
        apunta(hora, "llega", uno, otro, lectura)
        if manera == "atada":
            apunta(hora + 2 * AVISO, "llega", otro, uno, lectura)

    # region: discos
    while sucesos:
        hora, _, que, datos = heapq.heappop(sucesos)
        if que == "llega":
            disco, otro, lectura = datos
            if (disco, lectura) not in anuladas:
                disco.cola.append((lectura, otro))
        elif que == "anula":
            disco, lectura = datos
            anuladas.add((disco, lectura))
            disco.cola = [suya for suya in disco.cola if suya[0] != lectura]
        elif que == "acaba":
            disco, lectura = datos
            disco.leyendo = False
            tiempos.setdefault(lectura, hora - salio[lectura])
        if disco.cola and not disco.leyendo:
            lectura, otro = disco.cola.pop(0)
            disco.leyendo = True
            if manera == "atada":
                apunta(hora + AVISO, "anula", otro, lectura)
            tarda = azar.expovariate(1 / LECTURA)
            trabajo += tarda
            apunta(hora + tarda, "acaba", disco, lectura)
    # endregion

    orden = sorted(tiempos.values())
    return orden, trabajo / (hora * DISCOS)


print(f"{'':20}{'mediana':>8}{'p 90':>7}{'p 99':>7}{'p 99,9':>8}"
      f"{'ocupados':>10}")
for uso in 0.3, 0.6:
    print(f"discos al {100 * uso:.0f} %")
    for manera in "una", "atada":
        orden, real = simular(manera, uso)
        fila = [orden[int(len(orden) * p)] for p in (.5, .9, .99, .999)]
        nombre = "una sola copia" if manera == "una" else "atada a dos"
        print(f"  {nombre:18}" + "{:8.0f}{:7.0f}{:7.0f}{:8.0f}".format(*fila)
              + f"{100 * real:8.0f} %")
