"""La versión 2 añade una masa, que vale 1 si nadie dice otra cosa."""

import struct
import sys

import capn
from flat import Constructor, lee_campo, sigue, una
from particula import UNA
from vista import Vista


# region: flat
def con_masa(p, masa):
    """Es el octavo campo de la tabla. Va detrás de los que había."""
    c = Constructor()
    return c.termina(una(c, p, ("<f", masa, 1.0)))


def edad_y_masa(bytes_):
    vista = Vista(bytes_)
    tabla = sigue(vista, 0)
    return (lee_campo(vista, tabla, 6, "<I", 0),
            lee_campo(vista, tabla, 7, "<f", 1.0))
# endregion


# region: xor
def bits(numero):
    return struct.unpack("<I", struct.pack("<f", numero))[0]


def pon_masa(bytes_, masa):
    """Cabe en el hueco que quedaba al final de la partícula."""
    return bytes_[:44] + struct.pack("<I", bits(masa) ^ bits(1.0))


def lee_masa(bytes_):
    guardado = struct.unpack_from("<I", bytes_, 44)[0]
    return struct.unpack("<f", struct.pack("<I", guardado ^ bits(1.0)))[0]
# endregion


def en_flat():
    c = Constructor()
    for quien, bytes_ in (("de la versión 1", c.termina(una(c, UNA))),
                          ("con masa 1", con_masa(UNA, 1.0)),
                          ("con masa 2.5", con_masa(UNA, 2.5))):
        edad, masa = edad_y_masa(bytes_)
        print(f"{quien:16} {len(bytes_)} bytes   edad {edad}, masa {masa}")


def en_capn():
    vieja = capn.particula(UNA)
    for quien, bytes_ in (("de la versión 1", vieja),
                          ("con masa 1", pon_masa(vieja, 1.0)),
                          ("con masa 2.5", pon_masa(vieja, 2.5))):
        print(f"{quien:16} {len(bytes_)} bytes   guarda"
              f" {bytes_[44:].hex(' ')}, masa {lee_masa(bytes_)}")


{"flat": en_flat, "capn": en_capn}[sys.argv[1]]()
