"""Cuatro maneras de entregar lo que llega de los demás."""

from typing import NamedTuple

AQUI = ("ana", "bea", "caro")


class Mensaje(NamedTuple):
    texto: str
    de: int       # quién lo manda
    numero: int   # cuántos había mandado ya
    vistos: tuple  # cuántos de cada uno había entregado al mandarlo
    puesto: int   # el que le ha dado la encargada


class Entrega:
    """Guarda lo que llega hasta que le toca."""

    def __init__(self):
        self.guardados, self.dados = [], [0] * len(AQUI)

    # region: entrega
    def llega(self, mensaje):
        self.guardados.append(mensaje)
        salen = []
        while listo := next(filter(self.le_toca, self.guardados), None):
            self.guardados.remove(listo)
            self.dados[listo.de] += 1
            salen.append(listo)
        return salen
    # endregion


class SinMas(Entrega):
    def le_toca(self, m):
        return True


# region: ordenes
class Fifo(Entrega):
    def le_toca(self, m):
        return m.numero == self.dados[m.de]


class Causal(Entrega):
    def le_toca(self, m):
        return m.numero == self.dados[m.de] and all(
            suyos <= mios for suyos, mios in zip(m.vistos, self.dados))


class Total(Entrega):
    def le_toca(self, m):
        return m.puesto == sum(self.dados)
# endregion
