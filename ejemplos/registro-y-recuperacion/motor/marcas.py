"""Volver a un punto de la transacción y seguir desde ahí."""

from functools import partial

from cortar import prueba
from motor import Motor
from recuperar import recupera


# region: marcas
class ConMarcas(Motor):
    def marca(self, tx):
        return self.activas.get(tx, 0)

    def vuelve(self, tx, marca):
        """Deshace lo que se ha hecho después de esa marca."""
        lsn = self.activas.get(tx, 0)
        while lsn > marca:
            lsn = self.deshaz(lsn)
# endregion


# region: dudas
class ConDudas(ConMarcas):
    """Antes de acabar, cada transacción hace algo y se arrepiente. Dos
    veces, y la segunda deshace también lo que quedaba de la primera."""

    def duda(self, tx):
        primera = self.marca(tx)
        self.suma_a(tx, 0, 7)
        segunda = self.marca(tx)
        self.suma_a(tx, 5, 7)
        self.vuelve(tx, segunda)
        self.vuelve(tx, primera)

    def confirma(self, tx):
        self.duda(tx)
        super().confirma(tx)

    def aborta(self, tx):
        self.duda(tx)
        super().aborta(tx)
# endregion


una, mal, dos, peor = prueba(partial(recupera, motor=ConDudas), ConDudas)
print(f"con un corte, {mal} mal de {una}")
print(f"con dos, {peor} mal de {dos}")
