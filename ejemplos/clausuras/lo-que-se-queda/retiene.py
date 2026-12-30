import tracemalloc

# region: funciones
def guarda_la_caja():
    caja = list(range(1_000_000))
    return lambda: len(caja)

def guarda_el_numero():
    caja = list(range(1_000_000))
    cuantas = len(caja)
    return lambda: cuantas
# endregion

for crea in (guarda_la_caja, guarda_el_numero):
    tracemalloc.start()
    cuenta = crea()
    ocupado, _ = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    print(f"{crea.__name__}: responde {cuenta()} y siguen ocupados {ocupado / 1e6:.1f} millones de bytes")
    del cuenta
