"""El mismo contador, mandando lo que hay o mandando lo que se hace."""

from random import Random

from contadores import Contador


# region: estilos
class PorEstado(Contador):
    """Manda el contador entero, y quien lo recibe lo mezcla."""
    def cambia(self, copia):
        self.suma(copia)
        return list(self.de)

    def recibe(self, casillas):
        self.de = [max(a, b) for a, b in zip(self.de, casillas)]


class PorOperaciones:
    """Manda «uno más», y quien lo recibe lo suma."""
    def __init__(self, copias):
        self.n = 0

    def cambia(self, copia):
        self.n += 1
        return 1

    def recibe(self, cuanto):
        self.n += cuanto

    def valor(self):
        return self.n
# endregion


# region: red
def simular(tipo, pierde, repite, cambios=100, copias=3):
    """Cada cambio se manda a las otras, y llegan en cualquier orden.
    La red hace lo que quiere con todos los mensajes menos el último
    de cada copia."""
    azar = Random(5)
    todas = [tipo(copias) for _ in range(copias)]
    viajan = []
    for n in range(cambios):
        una = n % copias
        mensaje = todas[una].cambia(una)
        ultimo = n >= cambios - copias
        for otra in range(copias):
            if otra != una and (ultimo or azar.random() >= pierde):
                veces = 2 if azar.random() < repite else 1
                viajan += [(otra, mensaje)] * veces
    azar.shuffle(viajan)
    for otra, mensaje in viajan:
        todas[otra].recibe(mensaje)
    return [una.valor() for una in todas]
# endregion


if __name__ == "__main__":
    print("cien visitas en tres copias")
    print("la red           se manda el estado    se manda lo que se hace")
    for nombre, pierde, repite in (
        ("desordena", 0, 0), ("además repite", 0, 0.1),
        ("además pierde", 0.1, 0.1),
    ):
        print(f"{nombre:15}", simular(PorEstado, pierde, repite),
              "      ", simular(PorOperaciones, pierde, repite))
