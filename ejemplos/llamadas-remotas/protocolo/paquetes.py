"""Lo que viaja en cada paquete: 24 bytes de cabecera y los datos."""

import struct
from enum import IntEnum
from typing import NamedTuple


class Clase(IntEnum):
    LLAMADA = 1
    RESULTADO = 2
    ACUSE = 3
    SONDEO = 4
    RECHAZO = 5  # lo que se pide ya no se ofrece aquí


# region: paquete
class Paquete(NamedTuple):
    clase: Clase
    pide_acuse: bool
    procedimiento: int   # cuál de los de la interfaz
    maquina: int         # la que llama
    proceso: int         # y cuál de sus procesos
    conversacion: int    # cambia cada vez que esa máquina arranca
    numero: int          # crece con cada llamada
    indice: int          # en qué fila de la tabla del servidor está
    identificador: int   # el que tenía esa fila al enlazar
    datos: bytes = b""


CABECERA = struct.Struct(">B?HHHIIII")
# endregion


def a_bytes(paquete):
    *cabecera, datos = paquete
    return CABECERA.pack(*cabecera) + datos


def de_bytes(octetos):
    clase, *resto = CABECERA.unpack_from(octetos)
    return Paquete(Clase(clase), *resto, octetos[CABECERA.size:])
