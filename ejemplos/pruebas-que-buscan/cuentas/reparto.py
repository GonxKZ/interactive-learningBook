"""Qué clase de cuentas salen al repartir los números por igual entre todos los de 64 bits."""

import random

from busca import modelo, parejo

azar = random.Random(1)
parejas = [(parejo(azar), parejo(azar)) for _ in range(100_000)]


def de_cada_mil(cumple):
    return round(1000 * sum(cumple(a, b) for a, b in parejas) / len(parejas))


print("de cada mil productos se desbordan", de_cada_mil(lambda a, b: modelo(a, "*", b) == "desbordamiento"))
print("de cada mil cocientes valen 0, 1 o -1", de_cada_mil(lambda a, b: modelo(a, "/", b) in ("0", "1", "-1")))
print("de cada mil divisores son 0, 1 o -1", de_cada_mil(lambda a, b: abs(b) < 2))
