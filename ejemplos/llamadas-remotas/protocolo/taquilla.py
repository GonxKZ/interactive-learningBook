# region: taquilla
class Taquilla:
    """El servidor. No sabe que lo llaman desde otra máquina."""

    def __init__(self, butacas=200):
        self.butacas, self.vendidas = butacas, []

    def compra(self, nombre):
        self.vendidas.append(nombre)
        return len(self.vendidas)

    def libres(self):
        return self.butacas - len(self.vendidas)
# endregion
