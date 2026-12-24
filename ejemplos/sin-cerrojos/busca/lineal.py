"""Decide si una historia es linealizable: si se puede elegir para cada
operación un instante entre que empieza y que acaba de forma que, hechas
en ese orden y de una en una, den lo mismo que dieron."""
from collections import namedtuple

Operacion = namedtuple("Operacion", "hilo empieza acaba que dato dio")


# region: orden
def orden_valido(historia, estado, hacer):
    """Un orden que sirve, o None. `hacer` dice qué devuelve cada
    operación hecha sola y en qué estado deja la estructura."""
    if not historia:
        return []
    # La primera tiene que haber empezado antes de que acabe ninguna.
    tope = min(op.acaba for op in historia)
    for op in historia:
        if op.empieza > tope:
            continue
        nuevo, daria = hacer(estado, op.que, op.dato)
        if daria != op.dio:
            continue
        resto = orden_valido([o for o in historia if o is not op],
                             nuevo, hacer)
        if resto is not None:
            return [op] + resto
    return None
# endregion


# region: hacer
def en_cola(estado, que, dato):
    if que == "mete":
        return estado + (dato,), None
    return estado[1:], (estado[0] if estado else None)


def en_pila(estado, que, dato):
    if que == "mete":
        return (dato,) + estado, None
    return estado[1:], (estado[0] if estado else None)
# endregion
