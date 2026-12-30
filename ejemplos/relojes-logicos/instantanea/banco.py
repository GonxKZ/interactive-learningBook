"""Sucursales que se mandan dinero, y tres maneras de contarlo."""

from typing import NamedTuple

MARCADOR = "marcador"


class Sucursal(NamedTuple):
    dinero: int
    planes: tuple            # envíos que le quedan: (a quién, cuánto)
    anotado: tuple | None    # su dinero y sus planes al anotarse
    cerrados: frozenset      # de quién ha llegado ya el marcador
    en_camino: tuple         # lo que venía ya: (de quién, cuánto)


def nueva(dinero, planes):
    return Sucursal(dinero, planes, None, frozenset(), ())


def enviar(canales, de, a, que):
    return {**canales, (de, a): (*canales[de, a], que)}


def mandar(s, yo, a, cuanto, canales):
    canales = enviar(canales, yo, a, cuanto)
    return s._replace(dinero=s.dinero - cuanto), canales


# region: anotar
def anotarse(s, yo, canales):
    """Guarda lo que tiene y manda un marcador por cada canal."""
    s = s._replace(anotado=(s.dinero, s.planes))
    for de, a in canales:
        if de == yo:
            canales = enviar(canales, de, a, MARCADOR)
    return s, canales
# endregion


# region: recibir
def recibir(s, yo, de, que, canales):
    if que == MARCADOR:
        if s.anotado is None:
            s, canales = anotarse(s, yo, canales)
        return s._replace(cerrados=s.cerrados | {de}), canales
    if s.anotado is not None and de not in s.cerrados:
        s = s._replace(en_camino=(*s.en_camino, (de, que)))
    return s._replace(dinero=s.dinero + que), canales
# endregion


def total(sucursales):
    """El dinero de la foto, o None si no está terminada."""
    if any(s.anotado is None or len(s.cerrados) < len(sucursales) - 1
           for s in sucursales):
        return None
    return sum(s.anotado[0] + sum(cuanto for _, cuanto in s.en_camino)
               for s in sucursales)
