import tracemalloc

class Pendiente:
    def __init__(self, calculo):
        self.calculo = calculo

    def valor(self):
        if self.calculo is not None:
            self.resultado = self.calculo()
            self.calculo = None
        return self.resultado

# region: medias
def otro(par, x):
    """Un par pendiente: la suma y la cuenta, con `x` añadido."""
    return Pendiente(lambda: (Pendiente(lambda: par.valor()[0].valor() + x),
                              Pendiente(lambda: par.valor()[1].valor() + 1)))

def forzando_el_par(n):
    par = Pendiente(lambda: (Pendiente(lambda: 0), Pendiente(lambda: 0)))
    for x in range(n):
        par = otro(par, x)
        par.valor()
    return par

def forzando_las_partes(n):
    par = Pendiente(lambda: (Pendiente(lambda: 0), Pendiente(lambda: 0)))
    for x in range(n):
        par = otro(par, x)
        suma, cuenta = par.valor()
        suma.valor()
        cuenta.valor()
    return par
# endregion

for f in (forzando_el_par, forzando_las_partes):
    tracemalloc.start()
    par = f(100_000)
    ocupa, _ = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    print(f"{f.__name__} tiene ocupados {ocupa / 1e6:.1f} millones de bytes")
    suma, cuenta = par.valor()
    try:
        print("  y la media es", suma.valor() / cuenta.valor())
    except RecursionError:
        print("  y al pedir la suma, RecursionError")
