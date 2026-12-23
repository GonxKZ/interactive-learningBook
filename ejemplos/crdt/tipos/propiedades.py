"""Las tres propiedades, buscadas con estados al azar."""

from copy import deepcopy
from random import Random

from conjuntos import ConEtiquetas, DosFases, GanaElUltimo
from contadores import Contador, Saldo
from registros import DeVariosValores


class Mayor:
    """Un número solo, y al mezclar vale el mayor."""
    def __init__(self):
        self.n = 0

    def estado(self):
        return self.n

    def mezcla(self, otro):
        self.n = max(self.n, otro.n)


class Suma(Mayor):
    """Un número solo, y al mezclar se suman."""
    def mezcla(self, otro):
        self.n += otro.n


class PorHora:
    """El de la hora más alta, sin nada que decida los empates."""
    def __init__(self):
        self.hora, self.valor = 0, None

    def estado(self):
        return self.hora, self.valor

    def mezcla(self, otro):
        if otro.hora > self.hora:
            self.hora, self.valor = otro.hora, otro.valor


def cambia_numero(azar, x, copia):
    x.n += 1


def cambia_hora(azar, x, copia):
    x.hora += azar.randrange(3)
    x.valor = f"{copia}{x.hora}"


def cambia_contador(azar, x, copia):
    x.suma(copia, azar.randrange(1, 4))


def cambia_saldo(azar, x, copia):
    x.suma(copia, azar.choice((-2, -1, 1, 2)))


def cambia_conjunto(azar, x, copia):
    azar.choice((x.pon, x.quita))(azar.choice("abc"))


def cambia_registro(azar, x, copia):
    x.pon(copia, azar.choice("abc"))


# region: propiedades
def une(a, b):
    a = deepcopy(a)
    a.mezcla(b)
    return a


def iguales(a, b):
    """Lo mismo guardado, sin mirar de quién es la copia."""
    return a.estado() == b.estado()


PROPIEDADES = {
    "da igual el orden": lambda a, b, c:
        iguales(une(a, b), une(b, a)),
    "da igual por dónde": lambda a, b, c:
        iguales(une(une(a, b), c), une(a, une(b, c))),
    "da igual repetir": lambda a, b, c:
        iguales(une(une(a, b), b), une(a, b)),
}


def tres_copias(azar, nuevo, cambia):
    """Cambian cada una por su lado y a veces se mezclan."""
    copias = [nuevo(n) for n in range(3)]
    for _ in range(azar.randrange(12)):
        una, otra = azar.sample(range(3), 2)
        if azar.random() < 0.6:
            cambia(azar, copias[una], una)
        else:
            copias[una].mezcla(copias[otra])
    return copias
# endregion


TIPOS = {
    "un número, el mayor": (lambda n: Mayor(), cambia_numero),
    "un número, la suma": (lambda n: Suma(), cambia_numero),
    "contador con casillas": (lambda n: Contador(3), cambia_contador),
    "contador que resta": (lambda n: Saldo(3), cambia_saldo),
    "la última hora": (lambda n: PorHora(), cambia_hora),
    "conjunto, gana el último": (GanaElUltimo, cambia_conjunto),
    "registro de varios": (lambda n: DeVariosValores(3), cambia_registro),
    "conjunto en dos fases": (DosFases, cambia_conjunto),
    "conjunto con etiquetas": (ConEtiquetas, cambia_conjunto),
}

if __name__ == "__main__":
    print("fallos de cada propiedad en 1000 tríos")
    print(f"{'':26}{'orden':>8}{'por dónde':>12}{'repetir':>10}")
    for nombre, (nuevo, cambia) in TIPOS.items():
        azar, fallos = Random(2011), [0, 0, 0]
        for _ in range(1000):
            trio = tres_copias(azar, nuevo, cambia)
            for i, cumple in enumerate(PROPIEDADES.values()):
                fallos[i] += not cumple(*trio)
        print(f"{nombre:26}{fallos[0]:8}{fallos[1]:12}{fallos[2]:10}")
