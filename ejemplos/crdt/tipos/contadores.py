"""Contar visitas en tres copias que no se esperan."""


# region: contador
class Contador:
    """Una casilla para cada copia, y cada una solo toca la suya."""
    def __init__(self, copias):
        self.de = [0] * copias

    def suma(self, copia, cuanto=1):
        self.de[copia] += cuanto

    def valor(self):
        return sum(self.de)

    def estado(self):
        return self.de

    def mezcla(self, otro):
        self.de = [max(a, b) for a, b in zip(self.de, otro.de)]
# endregion


# region: resta
class Saldo:
    """Dos contadores que solo suben, uno con lo que entra y otro con
    lo que sale."""
    def __init__(self, copias):
        self.entra, self.sale = Contador(copias), Contador(copias)

    def suma(self, copia, cuanto):
        (self.entra if cuanto > 0 else self.sale).suma(copia, abs(cuanto))

    def valor(self):
        return self.entra.valor() - self.sale.valor()

    def estado(self):
        return self.entra.de, self.sale.de

    def mezcla(self, otro):
        self.entra.mezcla(otro.entra)
        self.sale.mezcla(otro.sale)
# endregion


def con_un_numero(mezcla):
    """Hay diez visitas, llega una a cada copia, y las tres se cuentan
    dos veces lo que tienen."""
    copias = [11, 11, 11]
    for _ in range(2):
        for a in range(3):
            for b in range(3):
                if a != b:
                    copias[a] = mezcla(copias[a], copias[b])
    return copias


def con_casillas():
    copias = [Contador(3) for _ in range(3)]
    for n, una in enumerate(copias):
        una.suma(0, 10)               # las diez de antes son de la primera
        una.suma(n)
    for _ in range(2):
        for a in copias:
            for b in copias:
                a.mezcla(b)
    return [una.valor() for una in copias]


if __name__ == "__main__":
    print("tenían 10 visitas, y ha llegado una a cada copia")
    print("un número, y vale el mayor:   ", con_un_numero(max))
    print("un número, y se suman:        ",
          con_un_numero(lambda a, b: a + b))
    print("una casilla para cada copia:  ", con_casillas())
