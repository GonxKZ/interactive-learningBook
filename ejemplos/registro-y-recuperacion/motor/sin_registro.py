"""Tres maneras de guardar sin registro. Ninguna roba, y todas fuerzan."""

import struct
from collections import defaultdict
from zlib import crc32

from cortar import PAGINAS
from motor import PAGINA, SALDOS, Pagina

MIDE = PAGINA.size


# region: directo
class Directo:
    """Al confirmar escribe en su sitio las páginas que ha cambiado."""

    def __init__(self, disco, caben=None):
        self.disco = disco
        self.cambios = defaultdict(list)  # lo de cada una, en memoria
        self.arranca()

    def arranca(self):
        """No hay nada que deshacer ni que rehacer."""

    def suma_a(self, tx, cuenta, cuanto):
        self.cambios[tx].append((*divmod(cuenta, SALDOS), cuanto))

    def aborta(self, tx):
        del self.cambios[tx]

    def confirma(self, tx):
        paginas = {}
        for numero, hueco, cuanto in self.cambios.pop(tx):
            pagina = paginas.setdefault(numero, self.pagina(numero))
            pagina.saldos[hueco] += cuanto
        self.guarda({n: p.bytes() for n, p in paginas.items()})

    def guarda(self, paginas):
        for numero, datos in paginas.items():
            self.disco.escribe("datos", self.sitio(numero), datos)
        self.disco.sincroniza("datos")

    def sitio(self, numero):
        return numero * MIDE

    def pagina(self, numero):
        return Pagina(self.disco.lee("datos", self.sitio(numero), MIDE))
# endregion

    def punto(self):
        """Solo lo hace el motor que tiene registro."""


# region: sombra
class Sombra(Directo):
    """Escribe las páginas en sitios libres y después cambia una raíz."""

    TABLA = struct.Struct(f"<{PAGINAS}Q")
    TABLAS = 2 * PAGINAS * MIDE  # van detrás de las páginas

    def arranca(self):
        # La raíz es un byte que dice cuál de las dos tablas vale.
        self.cual = self.disco.lee("raiz", 0, 1)[0]
        sitio = self.TABLAS + self.cual * self.TABLA.size
        self.tabla = [*self.TABLA.unpack(
            self.disco.lee("datos", sitio, self.TABLA.size))]

    def sitio(self, numero):
        return self.tabla[numero] * MIDE

    def guarda(self, paginas):
        libres = [s for s in range(2 * PAGINAS) if s not in self.tabla]
        nueva, otra = self.tabla[:], 1 - self.cual
        for (numero, datos), libre in zip(paginas.items(), libres):
            self.disco.escribe("datos", libre * MIDE, datos)
            nueva[numero] = libre
        self.disco.escribe("datos", self.TABLAS + otra * self.TABLA.size,
                           self.TABLA.pack(*nueva))
        self.disco.sincroniza("datos")
        self.disco.escribe("raiz", 0, bytes([otra]))  # es lo que confirma
        self.disco.sincroniza("raiz")
        self.cual, self.tabla = otra, nueva
# endregion


# region: diario
class Diario(Directo):
    """Copia las páginas viejas aparte antes de escribir encima."""

    CABEZA = struct.Struct("<II")  # cuántas hay y su suma
    COPIA = struct.Struct(f"<Q{MIDE}s")

    def arranca(self):
        """Si hay un diario entero, algo quedó a medias. Vuelve lo viejo."""
        cabeza = self.disco.lee("diario", 0, self.CABEZA.size)
        cuantas, suma = self.CABEZA.unpack(cabeza)
        copias = self.disco.lee("diario", self.CABEZA.size,
                                cuantas * self.COPIA.size)
        if cuantas and crc32(copias) == suma:
            super().guarda(dict(self.COPIA.iter_unpack(copias)))
            self.borra()

    def guarda(self, paginas):
        copias = [self.COPIA.pack(n, self.pagina(n).bytes())
                  for n in paginas]
        cabeza = self.CABEZA.pack(len(copias), crc32(b"".join(copias)))
        sitio = 0
        for trozo in cabeza, *copias:
            self.disco.escribe("diario", sitio, trozo)
            sitio += len(trozo)
        self.disco.sincroniza("diario")
        super().guarda(paginas)
        self.borra()  # es lo que confirma

    def borra(self):
        self.disco.escribe("diario", 0, bytes(self.CABEZA.size))
        self.disco.sincroniza("diario")
# endregion
