"""Pedir una página y su hoja de estilos, con los números del libro de Grigorik."""

from itertools import accumulate

IDA, VUELTA = 28, 28
PREPARAR = {"página": 40, "estilos": 20}  # milisegundos dentro del servidor


def de_una_en_una(abrir_cada_vez):
    reloj = 0
    for tarda in PREPARAR.values():
        if abrir_cada_vez or reloj == 0:
            reloj += IDA + VUELTA
        reloj += IDA + tarda + VUELTA
    return reloj


def en_tuberia(a_la_vez):
    llegan = 2 * IDA + VUELTA  # el apretón de manos y el viaje de las peticiones
    listas = list(PREPARAR.values()) if a_la_vez else list(accumulate(PREPARAR.values()))
    # Las respuestas salen en el orden de las peticiones, y cada una espera a la anterior.
    salen = list(accumulate(listas, max))
    return llegan + salen[-1] + VUELTA


print(f"{de_una_en_una(True)} ms  una conexión para cada una")
print(f"{de_una_en_una(False)} ms  la misma conexión para las dos")
print(f"{en_tuberia(False)} ms  las dos peticiones seguidas")
print(f"{en_tuberia(True)} ms  y además preparadas a la vez")
