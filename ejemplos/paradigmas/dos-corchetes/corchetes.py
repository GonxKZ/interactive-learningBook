import tracemalloc

velocidades = [i % 2000 - 999 for i in range(1_000_000)]

# region: versiones
def con_corchetes():
    return sum([v * v for v in velocidades if v > 0])

def sin_corchetes():
    return sum(v * v for v in velocidades if v > 0)
# endregion

for version in (con_corchetes, sin_corchetes):
    tracemalloc.start()
    suma = version()
    _, maximo = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    print(f"{version.__name__}: suma {suma}, hasta {maximo} bytes a la vez")
