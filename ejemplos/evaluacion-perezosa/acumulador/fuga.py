import tracemalloc

class Pendiente:
    def __init__(self, calculo):
        self.calculo = calculo

    def valor(self):
        if self.calculo is not None:
            self.resultado = self.calculo()
            self.calculo = None
        return self.resultado

# region: sumas
def suma_dejandolo(n):
    total = Pendiente(lambda: 0)
    for i in range(n):
        total = Pendiente(lambda antes=total, i=i: antes.valor() + i)
    return total

def suma_forzando(n):
    total = Pendiente(lambda: 0)
    for i in range(n):
        total = Pendiente(lambda antes=total, i=i: antes.valor() + i)
        total.valor()
    return total
# endregion

for suma in (suma_dejandolo, suma_forzando):
    tracemalloc.start()
    total = suma(100_000)
    ocupado, _ = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    print(f"{suma.__name__}(100000) tiene ocupados {ocupado / 1e6:.1f} millones de bytes")
    try:
        print("  y da", total.valor())
    except RecursionError:
        print("  y al pedirle el valor, RecursionError")
