"""Leer con la intención de escribir."""
from functools import partial

from almacen import Cerrojos
from comparar import reparte
from escenas import BANCO, GUARDIA, SALDOS


# region: reserva
class ConReserva(Cerrojos):
    def reserva(self, tx, clave):
        """Lee, y se queda ya con el cerrojo de escribir."""
        self.pide(tx, "X", clave)
        return self.datos.get(clave)


def traspaso():
    ana = yield "reserva", "ana"
    yield "escribe", "ana", ana - 100
    luis = yield "reserva", "luis"
    yield "escribe", "luis", luis + 100


def intereses():
    for cuenta in "ana", "luis":
        saldo = yield "reserva", cuenta
        yield "escribe", cuenta, saldo + saldo // 10
# endregion


def libra(quien, companera, orden):
    def programa():
        guardia = {}
        for clave in orden(quien, companera):
            guardia[clave] = yield "reserva", clave
        if set(guardia.values()) == {"de guardia"}:
            yield "escribe", quien, "libre"
    return programa


def como_vengan(*claves):
    return claves


def por_nombre(*claves):
    return sorted(claves)


if __name__ == "__main__":
    dos_fases = partial(ConReserva, "largo", "largo", "largo")
    pruebas = {
        "banco, leyendo": (SALDOS, BANCO),
        "banco, reservando": (SALDOS, [traspaso, intereses]),
    } | {
        f"médicos, {orden.__name__.replace('_', ' ')}": (
            GUARDIA, [libra("alba", "bruno", orden),
                      libra("bruno", "alba", orden)])
        for orden in (como_vengan, por_nombre)
    }
    for nombre, (datos, programas) in pruebas.items():
        mal, _, bloqueos, todas = reparte(dos_fases, datos, programas)
        print(f"{nombre:22} mal {mal}, "
              f"interbloqueos {bloqueos:3} de {todas}")
