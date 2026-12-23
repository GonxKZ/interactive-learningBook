"""Lee un archivo de SQLite sin SQLite, de página en página."""

import os
from struct import unpack_from

PAGINA = 4096
HOJA, NODO = 0x0d, 0x05                 # de una tabla
HOJA_DE_INDICE, NODO_DE_INDICE = 0x0a, 0x02


# region: lee
class Archivo:
    def __init__(self, nombre):
        self.abierto = os.open(nombre, os.O_RDONLY)
        self.leidas = []

    def lee(self, numero):
        """La página 1 empieza en el byte 0, y la 2, en el 4096."""
        self.leidas.append(numero)
        return Pagina(os.pread(self.abierto, PAGINA, (numero - 1) * PAGINA),
                      empieza=100 if numero == 1 else 0)
# endregion


# region: pagina
class Pagina:
    def __init__(self, datos, empieza):
        self.datos = datos
        self.tipo, _, self.cuantas, self.contenido, _ = unpack_from(
            ">BHHHB", datos, empieza)
        self.es_hoja = self.tipo in (HOJA, HOJA_DE_INDICE)
        self.ranuras = empieza + (8 if self.es_hoja else 12)
        if not self.es_hoja:
            self.ultimo_hijo, = unpack_from(">I", datos, empieza + 8)

    def ranura(self, i):
        """En qué byte de la página empieza lo que guarda la ranura `i`."""
        return unpack_from(">H", self.datos, self.ranuras + 2 * i)[0]
# endregion

    def entero(self, donde):
        """Un entero de largo variable, y dónde acaba."""
        valor = 0
        for i in range(9):
            byte = self.datos[donde + i]
            if i == 8:
                return valor << 8 | byte, donde + 9
            valor = valor << 7 | byte & 0x7f
            if byte < 0x80:
                return valor, donde + i + 1

    def celda(self, i):
        """La clave de la ranura `i`, y su hijo o dónde empieza su fila."""
        donde = self.ranura(i)
        hijo = None
        if not self.es_hoja:
            hijo, = unpack_from(">I", self.datos, donde)
            donde += 4
        if self.tipo == NODO:
            return self.entero(donde)[0], hijo
        _, donde = self.entero(donde)               # lo que ocupa
        if self.tipo == HOJA:
            clave, donde = self.entero(donde)
            return clave, donde
        return self.fila(donde), hijo

    def fila(self, donde):
        """Los valores de una fila, según lo que dice su cabecera."""
        largo, sigue = self.entero(donde)
        cuerpo, tipos, valores = donde + largo, [], []
        while sigue < donde + largo:
            tipo, sigue = self.entero(sigue)
            tipos.append(tipo)
        for tipo in tipos:
            ocupa = (tipo - 12) // 2 if tipo > 11 else (
                0, 1, 2, 3, 4, 6, 8, 8, 0, 0)[tipo]
            trozo = self.datos[cuerpo:cuerpo + ocupa]
            cuerpo += ocupa
            valores.append(
                None if tipo == 0 else tipo - 8 if tipo in (8, 9)
                else trozo.decode() if tipo > 11
                else int.from_bytes(trozo, signed=True))
        return tuple(valores)


# region: busca
def busca(archivo, raiz, clave):
    """Baja desde la raíz hasta la hoja en la que tiene que estar."""
    pagina = archivo.lee(raiz)
    while True:
        i = primera(pagina, clave)
        if pagina.es_hoja:
            return pagina, i
        if i < pagina.cuantas:
            pagina = archivo.lee(pagina.celda(i)[1])
        else:
            pagina = archivo.lee(pagina.ultimo_hijo)


def primera(pagina, clave):
    """La primera ranura con una clave que no sea menor."""
    desde, hasta = 0, pagina.cuantas
    while desde < hasta:
        medio = (desde + hasta) // 2
        if pagina.celda(medio)[0] < clave:
            desde = medio + 1
        else:
            hasta = medio
    return desde
# endregion


def raices(archivo):
    """La página 1 es una tabla que dice dónde empieza cada una."""
    pagina, hay = archivo.lee(1), {}
    for i in range(pagina.cuantas):
        _, donde = pagina.celda(i)
        _, nombre, _, raiz, _ = pagina.fila(donde)
        hay[nombre] = raiz
    return hay
