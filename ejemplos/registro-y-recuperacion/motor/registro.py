"""Los apuntes del registro. Todos ocupan 48 bytes."""

import struct
import zlib
from enum import IntEnum
from typing import NamedTuple

FORMA = struct.Struct("<IHHQIIqqQ")
MIDE = FORMA.size


# region: campos
class Clase(IntEnum):
    CAMBIO = 1      # una transacción ha cambiado un saldo
    COMPENSA = 2    # se ha deshecho uno de esos cambios
    CONFIRMA = 3
    FIN = 4         # abortada, y ya está todo deshecho
    PUNTO = 5       # empieza un punto de control
    ACTIVA = 6      # una fila de la tabla de transacciones
    SUCIA = 7       # una fila de la tabla de páginas sucias
    FIN_PUNTO = 8


class Apunte(NamedTuple):
    clase: Clase
    tx: int = 0
    anterior: int = 0   # el apunte anterior de la misma transacción
    pagina: int = 0
    hueco: int = 0      # qué saldo de esa página
    viejo: int = 0
    nuevo: int = 0
    sigue: int = 0      # en los de compensación, por dónde seguir
# endregion


# region: suma
def codifica(apunte, suma_anterior):
    datos = FORMA.pack(0, *apunte)[4:]
    suma = zlib.crc32(datos, suma_anterior)
    return suma.to_bytes(4, "little") + datos


def suma_de(datos):
    return int.from_bytes(datos[:4], "little")


def vale(datos, suma_anterior):
    """Si está entero y es el que se escribió detrás del anterior."""
    suma = zlib.crc32(datos[4:], suma_anterior)
    return len(datos) == MIDE and suma_de(datos) == suma
# endregion


def descodifica(datos):
    _, clase, *resto = FORMA.unpack(datos)
    return Apunte(Clase(clase), *resto)
