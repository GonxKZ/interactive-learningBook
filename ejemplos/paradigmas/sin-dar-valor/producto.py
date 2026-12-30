import tracemalloc
from operator import mul

a = [i % 2000 - 999 for i in range(1_000_000)]
b = [7] * 1_000_000

def con_bucle(a, b):
    suma = 0
    for i in range(len(a)):
        suma += a[i] * b[i]
    return suma

def con_listas(a, b):
    return sum([x * y for x, y in list(zip(a, b))])

def de_una_en_una(a, b):
    return sum(map(mul, a, b))

for version in (con_bucle, con_listas, de_una_en_una):
    tracemalloc.start()
    producto = version(a, b)
    _, maximo = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    print(f"{version.__name__:14} {producto}  hasta {maximo} bytes a la vez")
