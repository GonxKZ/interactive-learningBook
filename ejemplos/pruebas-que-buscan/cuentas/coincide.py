"""Compara la división y el resto de un programa con `//` y `%` de Python."""

import random
import sys

from busca import con_bordes
from contesta import contesta

azar = random.Random(1)
parejas = [(con_bordes(azar), con_bordes(azar)) for _ in range(100_000)]
parejas = [(a, b) for a, b in parejas if b not in (0, -1)]
iguales = 0
for signo, python in ("/", lambda a, b: a // b), ("%", lambda a, b: a % b):
    dice = contesta([(a, signo, b) for a, b in parejas], sys.argv[1])
    iguales += sum(sale == str(python(a, b)) for sale, (a, b) in zip(dice, parejas))
print(f"{2 * len(parejas)} cuentas, y coinciden en {iguales}")
