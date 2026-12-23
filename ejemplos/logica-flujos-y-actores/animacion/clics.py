import tracemalloc

def siempre(color):
    return lambda t: color

def hasta(antes, instante, despues):
    return lambda t: antes(t) if t <= instante else despues(t)

def luz(clics):
    """Empieza en rojo y cambia con cada clic."""
    ahora = siempre("rojo")
    for n, instante in enumerate(clics):
        ahora = hasta(ahora, instante, siempre("verde" if n % 2 == 0 else "rojo"))
    return ahora

print([luz([2, 5, 6])(t) for t in (0, 3, 5.5, 9)])
for cuantos in (1_000, 100_000):
    tracemalloc.start()
    color = luz(range(cuantos))
    bytes_, _ = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    print(f"{cuantos} clics: {bytes_ // cuantos} bytes por cada uno")
