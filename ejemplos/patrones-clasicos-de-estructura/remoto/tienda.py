"""La tienda del juego, en este ordenador y en otro."""


# region: tienda
class Tienda:
    def __init__(self):
        self.monedas = 100
        self.precios = [3 + i % 7 for i in range(200)]

    def cuantas(self):
        return len(self.precios)

    def precio(self, i):
        return self.precios[i]

    def compra(self, i):
        self.monedas -= self.precios[i]
        return self.monedas
# endregion


class SinRespuesta(Exception):
    pass


class Red:
    """Cada viaje de ida y vuelta tarda 30 ms. Algunas vueltas se pierden."""

    def __init__(self, tienda, se_pierden=()):
        self.tienda, self.se_pierden = tienda, set(se_pierden)
        self.viajes = 0

    def pide(self, funcion, *datos):
        self.viajes += 1
        respuesta = getattr(self.tienda, funcion)(*datos)
        if self.viajes in self.se_pierden:
            raise SinRespuesta
        return respuesta


# region: remota
class TiendaRemota:
    """Las mismas funciones. Quien la usa no nota nada, o eso parece."""

    def __init__(self, red):
        self.red = red

    def cuantas(self):
        return self.red.pide("cuantas")

    def precio(self, i):
        return self.red.pide("precio", i)

    def compra(self, i):
        while True:
            try:
                return self.red.pide("compra", i)
            except SinRespuesta:
                pass  # se habrá perdido, otra vez
# endregion


# region: catalogo
def catalogo(tienda):
    return [tienda.precio(i) for i in range(tienda.cuantas())]
# endregion


# region: sellada
class TiendaConRecibos(Tienda):
    def __init__(self):
        super().__init__()
        self.recibos = {}

    def todos(self):
        return list(self.precios)

    def compra_una_vez(self, i, recibo):
        if recibo not in self.recibos:
            self.recibos[recibo] = self.compra(i)
        return self.recibos[recibo]
# endregion


def compra(red, i, recibo):
    while True:
        try:
            return red.pide("compra_una_vez", i, recibo)
        except SinRespuesta:
            pass


if __name__ == "__main__":
    import sys
    if sys.argv[1] == "catalogo":
        red = Red(Tienda())
        assert catalogo(TiendaRemota(red)) == catalogo(Tienda())
        print(f"en otro ordenador, precio a precio  "
              f"{red.viajes:4} viajes {red.viajes * 30:6} ms")
        red = Red(TiendaConRecibos())
        assert red.pide("todos") == catalogo(Tienda())
        print(f"en otro ordenador, todos juntos     "
              f"{red.viajes:4} viajes {red.viajes * 30:6} ms")
    else:
        aqui, alli = Tienda(), Tienda()
        print(f"en este ordenador quedan {aqui.compra(4)} monedas")
        remota = TiendaRemota(Red(alli, se_pierden=[1]))
        print(f"en el otro quedan        {remota.compra(4)}")
        con = TiendaConRecibos()
        print(f"y con un recibo          "
              f"{compra(Red(con, se_pierden=[1]), 4, 'compra-1')}")
