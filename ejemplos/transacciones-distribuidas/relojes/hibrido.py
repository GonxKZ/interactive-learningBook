"""Un reloj híbrido, y tres nodos que se pasan un recado."""


# region: hibrido
class Hibrido:
    """La hora del nodo y detrás un contador, para no ir nunca atrás."""

    def __init__(self, desvio):
        self.desvio, self.marca = desvio, (0, 0)

    def ahora(self, verdad):
        hora = verdad + self.desvio
        if hora > self.marca[0]:
            self.marca = hora, 0
        else:                            # la hora no ha avanzado bastante
            self.marca = self.marca[0], self.marca[1] + 1
        return self.marca

    def recibe(self, marca, verdad):
        """Lo que llega ocurrió antes, y su marca tiene que ser menor."""
        self.marca = max(self.marca, marca)
        return self.ahora(verdad)
# endregion


if __name__ == "__main__":
    ana, bea, caro = Hibrido(40), Hibrido(0), Hibrido(-30)
    print("de verdad                su reloj    marca")
    marca = ana.ahora(1000)
    print("  1000   Ana escribe         1040   ", *marca)
    marca = bea.recibe(marca, 1010)
    print("  1010   le llega a Bea      1010   ", *marca)
    marca = caro.recibe(marca, 1020)
    print("  1020   le llega a Caro      990   ", *marca)
    print("  1090   Caro escribe        1060   ", *caro.ahora(1090))
