class Lista:
    """El primer elemento, y el resto sin calcular hasta que alguien lo pida."""

    def __init__(self, primero, calcula_resto):
        self.primero, self.calcula_resto = primero, calcula_resto

    def resto(self):
        if self.calcula_resto is not None:
            self.lo_demas = self.calcula_resto()
            self.calcula_resto = None
        return self.lo_demas

# region: fibonacci
sumas = 0

def suma_dos(a, b):
    global sumas
    sumas += 1
    return Lista(a.primero + b.primero, lambda: suma_dos(a.resto(), b.resto()))

fib = Lista(0, lambda: Lista(1, lambda: suma_dos(fib, fib.resto())))
# endregion

def toma(n, lista):
    while n > 0:
        yield lista.primero
        n = n - 1
        lista = lista.resto() if n > 0 else None

print(list(toma(12, fib)), "con", sumas, "sumas")
print(list(toma(12, fib))[-1], "y siguen siendo", sumas)
print("la número 90 es", list(toma(91, fib))[-1], "con", sumas)
