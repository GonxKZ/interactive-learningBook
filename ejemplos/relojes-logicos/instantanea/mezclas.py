"""Todas las mezclas posibles de envíos, llegadas y anotaciones."""

from functools import cache
from itertools import permutations

import banco

# region: planes
PLANES = (((1, 10), (1, 30)), ((2, 20),), ((0, 40),))
TIENEN = 100
# endregion


def inicial(planes=PLANES, reglas=banco):
    cuantas = len(planes)
    return (tuple(reglas.nueva(TIENEN, p) for p in planes),
            tuple((par, ()) for par in permutations(range(cuantas), 2)))


def cambia(sucursales, yo, s):
    return (*sucursales[:yo], s, *sucursales[yo + 1:])


def pasos(estado, reglas, en_orden):
    sucursales, colas = estado
    canales = dict(colas)
    for yo, s in enumerate(sucursales):
        if s.planes:
            (a, cuanto), *quedan = s.planes
            t = s._replace(planes=tuple(quedan))
            t, nuevos = reglas.mandar(t, yo, a, cuanto, canales)
            yield cambia(sucursales, yo, t), tuple(nuevos.items())
    # La primera sucursal decide cuándo se hace la foto.
    if sucursales[0].anotado is None:
        t, nuevos = reglas.anotarse(sucursales[0], 0, canales)
        yield cambia(sucursales, 0, t), tuple(nuevos.items())
    for (de, yo), cola in colas:
        for i in range(min(len(cola), 1) if en_orden else len(cola)):
            sin = {**canales, (de, yo): (*cola[:i], *cola[i + 1:])}
            t, nuevos = reglas.recibir(
                sucursales[yo], yo, de, cola[i], sin)
            yield cambia(sucursales, yo, t), tuple(nuevos.items())


def contar(reglas=banco, en_orden=True, planes=PLANES):
    """Cuántas mezclas hay y en cuántas no cuadra el dinero."""
    esperado = TIENEN * len(planes)

    @cache
    def desde(estado):
        siguientes = list(pasos(estado, reglas, en_orden))
        if not siguientes:
            return 1, int(reglas.total(estado[0]) != esperado)
        return tuple(map(sum, zip(*map(desde, siguientes))))

    return desde(inicial(planes, reglas))
