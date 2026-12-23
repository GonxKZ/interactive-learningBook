"""La foto cuando los canales no respetan el orden."""

from typing import NamedTuple

from banco import MARCADOR, enviar
from mezclas import contar


class Sucursal(NamedTuple):
    dinero: int
    planes: tuple
    anotado: tuple | None
    mandados: tuple   # a quién, cada envío hecho antes de anotarse
    llegados: tuple   # de quién, cada envío que salió antes de anotarse
    avisos: tuple     # (de quién, cuántos dice que mandó antes)
    en_camino: tuple


def nueva(dinero, planes):
    return Sucursal(dinero, planes, None, (), (), (), ())


# region: reglas
def mandar(s, yo, a, cuanto, canales):
    """Cada envío dice si sale antes o después de anotarse."""
    despues = s.anotado is not None
    if not despues:
        s = s._replace(mandados=(*s.mandados, a))
    canales = enviar(canales, yo, a, (cuanto, despues))
    return s._replace(dinero=s.dinero - cuanto), canales


def anotarse(s, yo, canales):
    """El marcador dice cuántos envíos salieron antes que él."""
    s = s._replace(anotado=(s.dinero, s.planes))
    for de, a in canales:
        if de == yo:
            aviso = MARCADOR, s.mandados.count(a)
            canales = enviar(canales, de, a, aviso)
    return s, canales


def recibir(s, yo, de, que, canales):
    marcador = que[0] == MARCADOR
    if s.anotado is None and (marcador or que[1]):
        s, canales = anotarse(s, yo, canales)
    if marcador:
        return s._replace(avisos=(*s.avisos, (de, que[1]))), canales
    cuanto, despues = que
    if not despues:
        s = s._replace(llegados=(*s.llegados, de))
        if s.anotado:
            s = s._replace(en_camino=(*s.en_camino, (de, cuanto)))
    return s._replace(dinero=s.dinero + cuanto), canales


def terminada(s, cuantas):
    """Ha llegado el aviso de todas, y todo lo que anunciaban."""
    return s.anotado and len(s.avisos) == cuantas - 1 and all(
        s.llegados.count(de) == n for de, n in s.avisos)
# endregion


def total(sucursales):
    if not all(terminada(s, len(sucursales)) for s in sucursales):
        return None
    return sum(s.anotado[0] + sum(cuanto for _, cuanto in s.en_camino)
               for s in sucursales)


if __name__ == "__main__":
    import desorden
    import tarde
    for titulo, reglas, en_orden in (
        ("canales en orden", desorden, True),
        ("canales en desorden", desorden, False),
        ("  y si solo avisa el marcador", tarde, False),
    ):
        mezclas, mal = contar(reglas, en_orden)
        print(f"{titulo:30}{mal:10} mal de {mezclas}")
