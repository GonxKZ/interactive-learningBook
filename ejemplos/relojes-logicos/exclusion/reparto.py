"""El reparto de Lamport: un recurso, varias máquinas y nadie al mando."""

from typing import NamedTuple

PIDE, RECIBIDO, SUELTA = "pide", "recibido", "suelta"
LIBRE, ESPERA, USA, ACABO = "libre", "espera", "usa", "acabó"


class Proceso(NamedTuple):
    fase: str
    reloj: int
    cola: frozenset  # peticiones de todos, como pares (marca, quién)
    oido: tuple      # la última marca que ha llegado de cada uno


def nuevo(cuantos):
    return Proceso(LIBRE, 0, frozenset(), (0,) * cuantos)


# region: reglas
def pedir(p, yo):
    """Regla 1. Se apunta su petición y se la manda a todos."""
    marca = p.reloj + 1
    p = p._replace(fase=ESPERA, reloj=marca, cola=p.cola | {(marca, yo)})
    return p, (PIDE, marca)


def recibir(p, de, mensaje):
    """Reglas 2 y 4. Devuelve también lo que hay que contestar."""
    clase, marca = mensaje
    cola = p.cola
    if clase == PIDE:
        cola |= {(marca, de)}
    elif clase == SUELTA:
        cola = frozenset(c for c in cola if c[1] != de)
    oido = (*p.oido[:de], marca, *p.oido[de + 1:])
    p = p._replace(reloj=max(p.reloj, marca) + 1, cola=cola, oido=oido)
    return p, ((RECIBIDO, p.reloj) if clase == PIDE else None)


def le_toca(p, yo):
    """Regla 5. Va el primero, y ya sabe de todos algo posterior."""
    if p.fase != ESPERA:
        return False
    mia = next(c for c in p.cola if c[1] == yo)
    return mia == min(p.cola) and all(
        (marca, otro) > mia for otro, marca in enumerate(p.oido)
        if otro != yo)


def soltar(p, yo):
    """Regla 3. La quita de su cola y avisa a todos."""
    cola = frozenset(c for c in p.cola if c[1] != yo)
    p = p._replace(fase=ACABO, reloj=p.reloj + 1, cola=cola)
    return p, (SUELTA, p.reloj)
# endregion
