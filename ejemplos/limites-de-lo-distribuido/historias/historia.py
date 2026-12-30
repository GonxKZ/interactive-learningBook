"""Historias de lecturas y escrituras, vistas desde los clientes."""

from typing import NamedTuple


class Op(NamedTuple):
    quien: str
    pide: int       # cuándo sale la petición
    recibe: int     # cuándo tiene la respuesta
    que: str        # "escribe" o "lee"
    dato: str
    valor: int      # lo que escribe o lo que le contestan


# region: leer
def lee(texto):
    """Una línea por cliente. `x=1` escribe y `x?1` lee y le dicen 1. El
    primer carácter está donde se pide, y los guiones llegan hasta la
    respuesta."""
    ops = []
    for linea in texto.strip("\n").split("\n"):
        quien, dibujo = linea[:5].strip(), linea[5:]
        sitio = 0
        for trozo in dibujo.split(" "):
            if trozo:
                que = "escribe" if trozo[1] == "=" else "lee"
                ops.append(Op(quien, sitio, sitio + len(trozo) - 1, que,
                              trozo[0], int(trozo[2])))
            sitio += len(trozo) + 1
    return ops
# endregion
