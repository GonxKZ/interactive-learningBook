"""Cuatro maneras de guardar un conjunto en varias copias."""


# region: dos-fases
class DosFases:
    """Lo puesto y lo quitado, y ninguno de los dos mengua."""
    def __init__(self, copia):
        self.puesto, self.quitado = set(), set()

    def pon(self, cosa):
        self.puesto.add(cosa)

    def quita(self, cosa):
        self.quitado.add(cosa)

    def tiene(self, cosa):
        return cosa in self.puesto - self.quitado

    def estado(self):
        return self.puesto, self.quitado

    def mezcla(self, otro):
        self.puesto |= otro.puesto
        self.quitado |= otro.quitado
# endregion


# region: etiquetas
class ConEtiquetas:
    """Cada vez que se pone algo lleva una etiqueta que no se repite."""
    def __init__(self, copia):
        self.copia, self.numero = copia, 0
        self.puesto, self.quitadas = set(), set()

    def pon(self, cosa):
        self.numero += 1
        self.puesto.add((cosa, (self.copia, self.numero)))

    def quita(self, cosa):
        """Solo las etiquetas que se ven desde aquí."""
        self.quitadas |= {e for una, e in self.puesto if una == cosa}

    def tiene(self, cosa):
        return any(una == cosa and e not in self.quitadas
                   for una, e in self.puesto)

    def estado(self):
        return self.puesto, self.quitadas

    def mezcla(self, otro):
        self.puesto |= otro.puesto
        self.quitadas |= otro.quitadas
# endregion


class GanaElUltimo:
    """De cada cosa, si está y con qué marca de Lamport se dijo."""
    def __init__(self, copia):
        self.copia, self.reloj, self.sabe = copia, 0, {}

    def pon(self, cosa, esta=True):
        self.reloj += 1
        self.sabe[cosa] = (self.reloj, self.copia, esta)

    def quita(self, cosa):
        self.pon(cosa, esta=False)

    def tiene(self, cosa):
        return cosa in self.sabe and self.sabe[cosa][2]

    def estado(self):
        return self.sabe

    def mezcla(self, otro):
        self.reloj = max(self.reloj, otro.reloj)
        for cosa, dicho in otro.sabe.items():
            self.sabe[cosa] = max(dicho, self.sabe.get(cosa, dicho))


class Union:
    """El carrito de antes, que solo sabe unir lo que hay."""
    def __init__(self, copia):
        self.cosas = set()

    def pon(self, cosa):
        self.cosas.add(cosa)

    def quita(self, cosa):
        self.cosas.discard(cosa)

    def tiene(self, cosa):
        return cosa in self.cosas

    def mezcla(self, otro):
        self.cosas |= otro.cosas


def juntos(a, b):
    a.mezcla(b)
    b.mezcla(a)
    assert a.tiene("pan") == b.tiene("pan")
    return "sí" if a.tiene("pan") else "no"


# region: preguntas
def se_quita(a, b):
    a.pon("pan")
    juntos(a, b)
    a.quita("pan")                      # y la otra no hace nada
    return juntos(a, b)


def se_repone(a, b):
    se_quita(a, b)
    b.pon("pan")
    return juntos(a, b)


def a_la_vez(a, b):
    a.pon("pan")
    juntos(a, b)
    a.quita("pan")
    b.pon("pan")                        # sin saber que se ha quitado
    return juntos(a, b)
# endregion


TIPOS = {"unión": Union, "dos fases": DosFases,
         "gana el último": GanaElUltimo, "con etiquetas": ConEtiquetas}


if __name__ == "__main__":
    print("¿hay pan?       se quita  se repone  a la vez  a la vez,"
          " al revés")
    for nombre, tipo in TIPOS.items():
        fila = [
            pregunta(tipo(una), tipo(otra))
            for pregunta, una, otra in (
                (se_quita, "móvil", "portátil"),
                (se_repone, "móvil", "portátil"),
                (a_la_vez, "móvil", "portátil"),
                (a_la_vez, "portátil", "móvil"),
            )
        ]
        print(f"{nombre:14}{fila[0]:>10}{fila[1]:>11}{fila[2]:>10}"
              f"{fila[3]:>19}")
