"""La cartelera de un cine, preguntada de dos maneras."""

from functools import partial

import cabos
from cliente import Cliente
from red import Red
from servidor import Servidor


# region: interfaz
class Cartelera:
    def cuantas(self) -> int: ...
    def titulo(self, i: int) -> str: ...
    def hora(self, i: int) -> str: ...
    def entera(self) -> str: ...
# endregion


class DeVerdad:
    def __init__(self):
        self.pases = [(f"Película {i}", f"{16 + i % 8}:30")
                      for i in range(1, 31)]

    def cuantas(self):
        return len(self.pases)

    def titulo(self, i):
        return self.pases[i][0]

    def hora(self, i):
        return self.pases[i][1]

    def entera(self):
        return "\n".join(f"{hora} {titulo}" for titulo, hora in self.pases)


# region: dos
def como_si_estuviera_aqui(cartelera):
    return "\n".join(f"{cartelera.hora(i)} {cartelera.titulo(i)}"
                     for i in range(cartelera.cuantas()))


def sabiendo_que_no(cartelera):
    return cartelera.entera()
# endregion


de_cerca = DeVerdad()
exec(cabos.genera(Cartelera), vars(cabos))
for pinta in como_si_estuviera_aqui, sabiendo_que_no:
    red = Red(ida=20, callada=True)
    servidor = Servidor(red, reloj=1000)
    servidor.exporta("Cartelera", partial(cabos.despacha, de_cerca))
    cliente = Cliente(red)
    red.sitios = {"cliente": cliente, "servidor": servidor}
    lejos = cabos.CarteleraLejos(cliente, servidor.importa("Cartelera"))
    assert pinta(lejos) == pinta(de_cerca)
    print(f"{pinta.__name__:23} {cliente.numero:3} llamadas,"
          f" {red.ahora:5} ms")
