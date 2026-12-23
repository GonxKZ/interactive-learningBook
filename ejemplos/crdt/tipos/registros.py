"""El título de una nota, cambiado a la vez en dos aparatos."""


# region: varios
class DeVariosValores:
    """Guarda los que nadie ha visto y cambiado después."""
    def __init__(self, copias):
        self.copias, self.valores = copias, {}     # reloj: valor

    def pon(self, copia, valor):
        """El reloj nuevo es mayor que todos los que hay aquí."""
        reloj = [max(casilla) for casilla in
                 zip(*self.valores, [0] * self.copias)]
        reloj[copia] += 1
        self.valores = {tuple(reloj): valor}

    def estado(self):
        return self.valores

    def mezcla(self, otro):
        todos = self.valores | otro.valores
        self.valores = {
            reloj: valor for reloj, valor in todos.items()
            if not any(mayor(uno, reloj) for uno in todos)
        }


def mayor(uno, otro):
    return uno != otro and all(a >= b for a, b in zip(uno, otro))
# endregion


class GanaElUltimo:
    def __init__(self):
        self.marca, self.valor = (0, ""), None

    def pon(self, copia, valor):
        self.marca, self.valor = (self.marca[0] + 1, copia), valor

    def mezcla(self, otro):
        if otro.marca > self.marca:
            self.marca, self.valor = otro.marca, otro.valor


if __name__ == "__main__":
    movil, portatil = GanaElUltimo(), GanaElUltimo()
    movil.pon("móvil", "Compra")
    portatil.mezcla(movil)
    movil.pon("móvil", "Compra del sábado")
    portatil.pon("portátil", "Compra para la cena")
    movil.mezcla(portatil)
    portatil.mezcla(movil)
    assert movil.valor == portatil.valor
    print("gana el último:   ", movil.valor)

    movil, portatil = DeVariosValores(2), DeVariosValores(2)
    movil.pon(0, "Compra")
    portatil.mezcla(movil)
    movil.pon(0, "Compra del sábado")
    portatil.pon(1, "Compra para la cena")
    movil.mezcla(portatil)
    portatil.mezcla(movil)
    assert movil.valores == portatil.valores
    print("de varios valores:")
    for reloj, valor in sorted(movil.valores.items()):
        print("  ", list(reloj), valor)
    movil.pon(0, "Cena del sábado")
    portatil.mezcla(movil)
    print("y después de elegir:")
    for reloj, valor in portatil.valores.items():
        print("  ", list(reloj), valor)
