class Pendiente:
    def __init__(self, calculo):
        self.calculo = calculo

    def valor(self):
        if self.calculo is not None:
            self.resultado = self.calculo()
            self.calculo = None
        return self.resultado

# region: monada
# Un cálculo son una función que recorre los textos que produce y su resultado, pendiente.
def unidad(a):
    return lambda: iter(()), Pendiente(lambda: a)

def ata(m, k):
    salida, a = m
    resto = Pendiente(lambda: k(a.valor()))
    def textos():
        yield from salida()
        yield from resto.valor()[0]()
    return textos, Pendiente(lambda: resto.valor()[1].valor())

def di(texto):
    return lambda: iter((texto,)), Pendiente(lambda: None)
# endregion

# region: programa
def cuenta_desde(n):
    """No acaba nunca."""
    return ata(di(f"voy por {n}"), lambda _: cuenta_desde(n + 1))

salida, _ = cuenta_desde(1)
textos = salida()
for _ in range(3):
    print(next(textos))
# endregion
