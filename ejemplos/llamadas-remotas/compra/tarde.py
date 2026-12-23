"""Una petición repetida que llega cuando ya nadie la espera."""

import sys

from tienda import OtraPeticion, Tienda


# region: devuelve
class ConDevoluciones(Tienda):
    def devuelve(self, butaca):
        """No se borra: se dice que ya no vale."""
        self.base.execute(
            "UPDATE entradas SET estado = 'devuelta' WHERE butaca = ?",
            (butaca,))

    def olvida(self, cliente, identificador):
        """Lo que hace un sistema que solo se acuerda un rato."""
        self.base.execute(
            "DELETE FROM peticiones WHERE cliente = ? AND identificador = ?",
            (cliente, identificador))
# endregion


tienda = ConDevoluciones()
# region: historia
print("compra  ", tienda.compra("web", "7f3a", "ana"))
print("repite  ", tienda.compra("web", "7f3a", "ana"))
try:
    tienda.compra("web", "7f3a", "bea")
except OtraPeticion:
    print("el mismo identificador para bea: no se admite")
tienda.devuelve(1)
print("devuelta. Llega otra repetición con retraso")
if sys.argv[1:] == ["olvida"]:
    tienda.olvida("web", "7f3a")
print("contesta", tienda.compra("web", "7f3a", "ana"))
print("vendidas en total:", tienda.vendidas())
# endregion
