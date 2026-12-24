"""La misma función con números sacados como los de `busca.py`, la mitad de los bordes y la mitad de cualquier tamaño."""

import random

from envio import precio

MENOR, MAYOR = -(2**63), 2**63 - 1
BORDES = [0, 1, -1, 2, -2, MAYOR, MAYOR - 1, MENOR, MENOR + 1]
azar = random.Random(1)
fallan = 0
for _ in range(1_000_000):
    n = azar.choice(BORDES) if azar.random() < 0.5 else azar.randint(-(2 ** azar.randrange(64)), 2 ** azar.randrange(64) - 1)
    try:
        precio(n)
    except AssertionError:
        fallan += 1
print(f"1000000 números, y falla con {fallan}")
