"""Los comentarios de una foto, guardados de dos maneras."""

import sys

# region: supuestos
COMENTARIOS = 1000           # los que ya tiene la foto
SE_VEN = 50                  # los que enseña la página
LEEN = 200                   # páginas por segundo
ESCRIBEN = 2                 # comentarios nuevos por segundo
OCUPA = 24                   # bytes de cada uno, a quién y cuándo
# endregion


class Base:
    """La tabla de MySQL, que cuenta las filas que le piden."""

    def __init__(self):
        self.filas, self.leidas = list(range(COMENTARIOS)), 0

    def dame(self, desde, cuantos):
        trozo = self.filas[::-1][desde:desde + cuantos]
        self.leidas += len(trozo)
        return trozo


# region: al_lado
class AlLado:
    """La caché guarda la lista en una clave, y no sabe qué es."""

    def __init__(self, base):
        self.base, self.lista, self.viaja = base, None, 0

    def comenta(self, uno):
        self.base.filas.append(uno)
        self.lista = None                      # se borra entera

    def ultimos(self):
        if self.lista is None:
            self.lista = self.base.dame(0, 10**9)
        self.viaja += len(self.lista) * OCUPA  # y entera se la llevan
        return self.lista[:SE_VEN]
# endregion


# region: sabe
class SabeDeListas:
    """La caché sabe que es una lista ordenada por fecha."""

    def __init__(self, base):
        self.base, self.lista, self.viaja = base, None, 0

    def comenta(self, uno):
        self.base.filas.append(uno)
        if self.lista is not None:
            self.lista.insert(0, uno)

    def ultimos(self):
        if self.lista is None:
            self.lista = self.base.dame(0, SE_VEN)
        trozo = self.lista[:SE_VEN]
        self.viaja += len(trozo) * OCUPA
        return trozo
# endregion


print(f"{'en un segundo':20}{'filas de la base':>18}{'por la red':>14}")
vistos = []
for nombre, clase in ("al lado", AlLado), ("sabe de listas", SabeDeListas):
    cache = clase(Base())
    cache.ultimos()
    cache.base.leidas = cache.viaja = 0
    for turno in range(LEEN):
        if turno % (LEEN // ESCRIBEN) == 0:
            cache.comenta(COMENTARIOS + turno)
        ultimos = cache.ultimos()
    vistos.append(ultimos)
    print(f"{nombre:20}{cache.base.leidas:18}{cache.viaja / 1e6:11.2f} MB")
assert vistos[0] == vistos[1] or sys.exit("no ven lo mismo")
