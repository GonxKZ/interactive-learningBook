"""Varias transacciones a la vez, con los pasos en el orden que se diga."""
from itertools import permutations

from almacen import Aborta, Cerrojos, Espera


class Sesion:
    """Una transacción a medias. El programa es un generador de pasos."""

    def __init__(self, almacen, tx, programa):
        self.almacen, self.tx, self.programa = almacen, tx, programa()
        self.visto = []
        self.fin = None         # 'confirma' o 'aborta'
        self.paso = next(self.programa)

    # region: avanza
    def avanza(self):
        """Hace un paso. Devuelve False si le toca esperar."""
        try:
            if self.paso is None:
                self.almacen.confirma(self.tx)
                self.fin = "confirma"
                return True
            orden, *argumentos = self.paso
            if orden == "aborta":
                raise Aborta("lo pide el programa")
            dato = getattr(self.almacen, orden)(self.tx, *argumentos)
        except Espera:
            return False
        except Aborta as motivo:
            self.aborta(motivo)
            return True
        self.visto.append(dato)
        try:
            self.paso = self.programa.send(dato)
        except StopIteration:
            self.paso = None    # solo queda confirmar
        return True
    # endregion

    def aborta(self, motivo):
        self.almacen.deshaz(self.tx)
        self.fin, self.motivo = "aborta", motivo


# region: corre
def corre(almacen, programas, orden):
    """Da los pasos en ese orden. Quien espera lo vuelve a intentar."""
    sesiones = [Sesion(almacen, tx, programa)
                for tx, programa in enumerate(programas, 1)]
    interbloqueos = 0
    for tx in orden:
        if not sesiones[tx - 1].fin:
            sesiones[tx - 1].avanza()
    while vivas := [s for s in sesiones if not s.fin]:
        if not any([s.avanza() for s in vivas]):
            vivas[-1].aborta("interbloqueo")  # todas esperan
            interbloqueos += 1
    return sesiones, interbloqueos
# endregion


def cuantos_pasos(datos, programa):
    sesion = Sesion(Cerrojos(None, None, None, datos), 1, programa)
    pasos = 0
    while not sesion.fin:
        sesion.avanza()
        pasos += 1
    return pasos


def ordenes(pasos):
    """Todas las listas con tantos unos, doses… como diga `pasos`."""
    if not any(pasos):
        yield []
    for i, quedan in enumerate(pasos):
        if quedan:
            resto = [*pasos[:i], quedan - 1, *pasos[i + 1:]]
            for orden in ordenes(resto):
                yield [i + 1, *orden]


# region: vale
def vale(datos, programas, almacen, sesiones):
    """Si haberlas hecho de una en una podría haber dado lo mismo."""
    buenas = [s.tx for s in sesiones if s.fin == "confirma"]
    for orden in permutations(buenas):
        solo = Cerrojos(None, None, None, datos)
        visto = {}
        for tx in orden:
            sesion = Sesion(solo, tx, programas[tx - 1])
            while not sesion.fin:
                sesion.avanza()
            visto[tx] = sesion.visto
        iguales = all(visto[tx] == sesiones[tx - 1].visto for tx in buenas)
        if iguales and solo.datos == almacen.datos:
            return True
    return False
# endregion
