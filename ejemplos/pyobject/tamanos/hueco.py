import sys
from collections import Counter

class Particula:
    def __init__(self):
        self.x, self.v = 0.5, 3

class Apretada:
    __slots__ = "x", "v"
    def __init__(self):
        self.x, self.v = 0.5, 3

for clase in object, Particula, Apretada:
    hechos = [clase() for i in range(10_000)]
    saltos = [id(b) - id(a) for a, b in zip(hechos, hechos[1:])]
    [(salto, veces)] = Counter(saltos).most_common(1)
    print(clase.__name__, "getsizeof:", sys.getsizeof(hechos[0]),
          "cada una ocupa:", salto)
