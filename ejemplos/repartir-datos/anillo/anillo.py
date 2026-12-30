"""Un círculo de números. Cada máquina tiene en él unos cuantos puntos,
y cada clave es de la primera que encuentra hacia delante."""

from bisect import bisect_right, insort
from hashlib import md5


def sitio(nombre):
    """Un punto del círculo, que tiene 2^64."""
    return int.from_bytes(md5(str(nombre).encode()).digest()[:8])


# region: anillo
class Anillo:
    def __init__(self, puntos):
        self.puntos, self.circulo = puntos, []

    def entra(self, maquina, veces=1):
        for n in range(self.puntos * veces):
            insort(self.circulo, (sitio(f"{maquina}/{n}"), maquina))

    def sale(self, maquina):
        self.circulo = [punto for punto in self.circulo
                        if punto[1] != maquina]

    def de_quien(self, clave):
        i = bisect_right(self.circulo, sitio(clave), key=lambda p: p[0])
        return self.circulo[i % len(self.circulo)][1]
# endregion

    # region: preferencia
    def preferencia(self, clave, copias):
        """Las primeras máquinas distintas que hay hacia delante."""
        i = bisect_right(self.circulo, sitio(clave), key=lambda p: p[0])
        lista = []
        for punto, maquina in self.circulo[i:] + self.circulo[:i]:
            if maquina not in lista:
                lista.append(maquina)
            if len(lista) == copias:
                return lista
    # endregion
