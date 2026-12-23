class Pendiente:
    def __init__(self, calculo):
        self.calculo = calculo

    def valor(self):
        if self.calculo is not None:
            self.resultado = self.calculo()
            self.calculo = None
        return self.resultado

# region: monada
# Un cálculo recibe el contador de después y da su resultado y el contador de antes.
def unidad(a):
    return lambda despues: (Pendiente(lambda: a), despues)

def ata(m, k):
    def calculo(despues):
        segundo = Pendiente(lambda: k(primero.valor()[0])(despues))
        primero = Pendiente(lambda: m(Pendiente(lambda: segundo.valor()[1].valor())))
        return (Pendiente(lambda: segundo.valor()[0].valor()),
                Pendiente(lambda: primero.valor()[1].valor()))
    return calculo

def paso(despues):
    return Pendiente(lambda: None), Pendiente(lambda: despues.valor() + 1)

def faltan(despues):
    return despues, despues
# endregion

# region: programa
programa = ata(paso, lambda _:
           ata(faltan, lambda n:
           ata(paso, lambda _:
           ata(paso, lambda _:
           unidad(n)))))

resultado, antes = programa(Pendiente(lambda: 0))
print("cuando se preguntó, faltaban", resultado.valor().valor(), "pasos")
print("en total había", antes.valor())
# endregion
