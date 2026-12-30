"""Los doce operadores de Porter y Duff, con una regla de tres letras."""

ANCHO, ALTO = 9, 5


def a(c, f):  # el triángulo de arriba a la izquierda
    return c / ANCHO + f / ALTO < 1


def b(c, f):  # el de arriba a la derecha
    return (ANCHO - 1 - c) / ANCHO + f / ALTO < 1


# region: doce
# Cuánto queda de A y cuánto de B, según el alfa del otro.
OPERADORES = {
    "nada": lambda a, b: (0, 0),
    "A": lambda a, b: (1, 0),
    "B": lambda a, b: (0, 1),
    "A sobre B": lambda a, b: (1, 1 - a),
    "B sobre A": lambda a, b: (1 - b, 1),
    "A dentro de B": lambda a, b: (b, 0),
    "B dentro de A": lambda a, b: (0, a),
    "A fuera de B": lambda a, b: (1 - b, 0),
    "B fuera de A": lambda a, b: (0, 1 - a),
    "A encima de B": lambda a, b: (b, 1 - a),
    "B encima de A": lambda a, b: (1 - b, a),
    "A o B": lambda a, b: (1 - b, 1 - a),
}
# endregion

nombres = list(OPERADORES)
for desde in range(0, 12, 4):
    grupo = nombres[desde : desde + 4]
    print("".join(f"{n:<16}" for n in grupo).rstrip())
    for f in range(ALTO):
        linea = ""
        for n in grupo:
            for c in range(ANCHO):
                en_a, en_b = a(c, f), b(c, f)
                fa, fb = OPERADORES[n](en_a, en_b)
                linea += "A" if en_a and fa else "b" if en_b and fb else "."
            linea += " " * (16 - ANCHO)
        print(linea.rstrip())
    print()
