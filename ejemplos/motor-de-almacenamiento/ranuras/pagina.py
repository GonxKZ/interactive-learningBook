"""Una página con ranuras. Las ranuras crecen desde el principio y los
registros desde el final, y en medio queda lo que está libre."""

from struct import pack_into, unpack_from

PAGINA = 4096
CABECERA = 4            # cuántas ranuras hay, y dónde empieza lo último
RANURA = 4              # dónde empieza el registro, y cuánto ocupa


class NoCabe(Exception):
    pass


# region: pagina
class Pagina:
    def __init__(self):
        self.bytes = bytearray(PAGINA)
        self.cabecera(0, PAGINA)

    def cabecera(self, *nueva):
        if nueva:
            pack_into("<HH", self.bytes, 0, *nueva)
        return unpack_from("<HH", self.bytes, 0)

    def ranura(self, i, *nueva):
        if nueva:
            pack_into("<HH", self.bytes, CABECERA + RANURA * i, *nueva)
        return unpack_from("<HH", self.bytes, CABECERA + RANURA * i)

    def mete(self, registro):
        cuantas, tope = self.cabecera()
        empieza = tope - len(registro)
        if empieza < CABECERA + RANURA * (cuantas + 1):
            raise NoCabe
        self.bytes[empieza:tope] = registro
        self.ranura(cuantas, empieza, len(registro))
        self.cabecera(cuantas + 1, empieza)
        return cuantas

    def saca(self, i):
        empieza, ocupa = self.ranura(i)
        return bytes(self.bytes[empieza:empieza + ocupa])
# endregion

    # region: borra
    def borra(self, i):
        """La ranura se queda, a cero. El hueco del registro, también."""
        self.ranura(i, 0, 0)

    def compacta(self):
        """Junta los registros al final, y apunta en qué sitio están
        ahora. Los números de las ranuras no cambian."""
        cuantas, tope = self.cabecera()[0], PAGINA
        antes = bytes(self.bytes)
        for i in range(cuantas):
            empieza, ocupa = self.ranura(i)
            if ocupa:
                tope -= ocupa
                self.bytes[tope:tope + ocupa] = antes[empieza:
                                                      empieza + ocupa]
                self.ranura(i, tope, ocupa)
        self.cabecera(cuantas, tope)
    # endregion

    def libres(self):
        cuantas, tope = self.cabecera()
        return tope - CABECERA - RANURA * cuantas
