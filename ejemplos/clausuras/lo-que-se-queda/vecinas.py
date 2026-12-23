import tracemalloc

def sola():
    grande = [0] * 1_000_000
    cuantos = len(grande)
    return lambda: cuantos

def con_vecina():
    grande = [0] * 1_000_000
    cuantos = len(grande)
    vecina = lambda: len(grande)
    vecina()
    return lambda: cuantos

for crea in (sola, con_vecina):
    tracemalloc.start()
    f = crea()
    ocupado, _ = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    print(f"{crea.__name__}: responde {f()} y quedan {round(ocupado / 1e6)} millones de bytes")
