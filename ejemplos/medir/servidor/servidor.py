from math import ceil


# region: servidor
# El reloj es una variable, y todo va en milisegundos.
SERVICIO = 0.1
PARADA = (5000, 5100)


class Servidor:
    def __init__(self):
        self.libre = 0

    def atender(self, llega):
        empieza = max(llega, self.libre)
        if PARADA[0] <= empieza < PARADA[1]:
            empieza = PARADA[1]
        self.libre = empieza + SERVICIO
        return self.libre
# endregion


# region: clientes
def espera_la_respuesta(servidor):
    tardan, ahora = [], 0
    while ahora < 10_000:
        fin = servidor.atender(ahora)
        tardan.append(fin - ahora)
        ahora = max(ahora + 1, fin)
    return tardan


def a_su_hora(servidor):
    return [servidor.atender(hora) - hora for hora in range(10_000)]
# endregion


# region: corregido
def espera_y_corrige(servidor):
    tardan, fin = [], 0
    for hora in range(10_000):
        fin = servidor.atender(max(hora, fin))
        tardan.append(fin - hora)
    return tardan
# endregion


# region: percentil
def percentil(tardan, p):
    return sorted(tardan)[ceil(len(tardan) * p / 100) - 1]
# endregion


print(f"{'':20}{'medidas':>8}{'p50':>7}{'p99':>7}{'p99,9':>7}{'mayor':>7}")
for cliente in espera_la_respuesta, a_su_hora, espera_y_corrige:
    t = cliente(Servidor())
    print(f"{cliente.__name__.replace('_', ' '):20}{len(t):>8}"
          f"{percentil(t, 50):>7.1f}{percentil(t, 99):>7.1f}"
          f"{percentil(t, 99.9):>7.1f}{max(t):>7.1f}")
