def cuenta(texto, valor):
    print("  se calcula", texto)
    return valor

# region: pendiente
class Pendiente:
    """Un cálculo que se hace la primera vez que alguien pide su valor, y una sola vez."""

    def __init__(self, calculo):
        self.calculo = calculo

    def valor(self):
        if self.calculo is not None:
            self.resultado = self.calculo()
            self.calculo = None
        return self.resultado
# endregion

# region: funciones
def doble_por_valor(x):
    return x + x

def doble_por_nombre(x):
    return x() + x()

def doble_por_necesidad(x):
    return x.valor() + x.valor()
# endregion

# region: doble
if __name__ == "__main__":
    print("doble(3 * 4), por valor")
    print(" =", doble_por_valor(cuenta("3 * 4", 3 * 4)))
    print("doble(3 * 4), por nombre")
    print(" =", doble_por_nombre(lambda: cuenta("3 * 4", 3 * 4)))
    print("doble(3 * 4), por necesidad")
    print(" =", doble_por_necesidad(Pendiente(lambda: cuenta("3 * 4", 3 * 4))))
# endregion
