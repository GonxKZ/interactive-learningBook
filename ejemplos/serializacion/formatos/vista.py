"""Leer números de unos bytes, apuntando por dónde se pasa."""

import struct


# region: vista
class Vista:
    """Unos bytes en los que se lee por su sitio. Va apuntando cuántas
    lecturas se hacen y qué líneas de caché de 64 bytes se tocan."""

    def __init__(self, bytes_):
        self.bytes = bytes_
        self.lecturas, self.lineas = 0, set()

    def lee(self, formato, sitio):
        self.lecturas += 1
        ultimo = sitio + struct.calcsize(formato) - 1
        self.lineas |= {sitio // 64, ultimo // 64}
        return struct.unpack_from(formato, self.bytes, sitio)[0]
# endregion


def pinta(bytes_, trozos):
    """Escribe los bytes partidos en trozos, cada uno con lo que es."""
    sitio = 0
    for cuantos, que in trozos:
        hexa = bytes_[sitio:sitio + cuantos].hex(" ")
        print(f"{sitio:4}  {hexa:24}{que}")
        sitio += cuantos
    assert sitio == len(bytes_), (sitio, len(bytes_))
