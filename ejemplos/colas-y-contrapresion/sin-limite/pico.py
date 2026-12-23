"""Lo normal son 900 por segundo. Durante un minuto llegan 1200."""

from bisect import bisect_right

from reloj import SEGUNDO, atiende, cada

# region: pico
minuto = 60 * SEGUNDO
llegadas = [
    *range(0, minuto, cada(900)),
    *range(minuto, 2 * minuto, cada(1200)),
    *range(2 * minuto, 6 * minuto, cada(900)),
]
salidas = [sale for _, sale in atiende(llegadas)]
# endregion


def en_la_cola(cuando):
    return bisect_right(llegadas, cuando) - bisect_right(salidas, cuando)


print("minuto   en la cola")
for medio in range(2, 11):
    print(f"{medio / 2:>6} {en_la_cola(medio * minuto // 2):>12}")
