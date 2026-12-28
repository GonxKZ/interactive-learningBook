import time
import tracemalloc


class Pila[T]:
    def __init__(self) -> None:
        self.datos: list[T] = []

    def meter(self, x: T) -> None:
        self.datos.append(x)


def mayores[T](p: Pila[T], que: T) -> int:
    n = 0
    for x in p.datos:
        if x > que:
            n += 1
    return n


def llenar(cuantos: int) -> Pila[int]:
    p = Pila[int]()
    for i in range(cuantos):
        p.meter(1000 + i * 7919 % 1_000_003)
    return p


tracemalloc.start()
muchas = llenar(1_000_000)
ocupa = tracemalloc.get_traced_memory()[0]
tracemalloc.stop()
pocas = llenar(10_000)
mejor = 1.0
fin = time.perf_counter() + 3
while time.perf_counter() < fin:
    antes = time.perf_counter()
    mayores(pocas, 500_000)
    mejor = min(mejor, time.perf_counter() - antes)
print("Python", ocupa / 1e6, mejor * 1e6)
