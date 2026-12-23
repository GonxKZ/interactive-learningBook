"""Ingresar dinero con una red que pierde y repite peticiones."""

from collections import Counter
from random import Random


# region: ultimo
class SoloElUltimo:
    """De cada cliente recuerda la última petición, como en 1984."""

    def __init__(self):
        self.saldo, self.ultima = Counter(), {}

    def ingresa(self, cliente, identificador, euros):
        if self.ultima.get(cliente) != identificador:
            self.saldo[cliente] += euros
            self.ultima[cliente] = identificador
        return "hecho"
# endregion


# region: todas
class Todas:
    """Recuerda todas, con lo que pedían y lo que se contestó."""

    def __init__(self):
        self.saldo, self.hechas = Counter(), {}

    def ingresa(self, cliente, identificador, euros):
        pedia, respuesta = self.hechas.get((cliente, identificador),
                                           (euros, None))
        if pedia != euros:
            raise ValueError("ese identificador era de otro ingreso")
        if respuesta is None:
            self.saldo[cliente] += euros
            respuesta = f"tienes {self.saldo[cliente]}"
            self.hechas[cliente, identificador] = euros, respuesta
        return respuesta
# endregion


# region: prueba
def prueba(banco, azar, a_la_vez):
    """Un cliente hace veinte ingresos de un euro. La red pierde peticiones
    y respuestas, y él repite lo que no le han contestado."""
    faltan = [f"ingreso {n}" for n in range(20)]
    while faltan:
        cual = azar.choice(faltan[:a_la_vez])
        if azar.random() < 0.3:
            continue            # se pierde la petición
        banco.ingresa("ana", cual, 1)
        if azar.random() < 0.3:
            continue            # se pierde la respuesta
        faltan.remove(cual)
    return banco.saldo["ana"]
# endregion


for clase in SoloElUltimo, Todas:
    for a_la_vez in 1, 3:
        mal = sum(prueba(clase(), Random(n), a_la_vez) != 20
                  for n in range(1000))
        print(f"{clase.__name__:13} con {a_la_vez} a la vez:"
              f" {mal:4} pruebas mal de 1000")
