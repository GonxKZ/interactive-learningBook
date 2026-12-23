"""Lo que ocupa cada tipo, empaquetado para guardarlo en el disco.

Cada cosa es un número de ocho bytes, cada contador, otros ocho, y para
decir qué copia es bastan cuatro."""

from random import Random
from struct import pack

from vector import SinLapidas

VIVAS, CAMBIOS = 1000, 10_000


# region: pesan
def contador(copias):
    return pack(f"<{copias}Q", *range(copias))


def contador_que_resta(copias):
    return contador(copias) * 2


def ultima_hora(copias):
    return pack("<QQI", 7, 1, 0)           # el valor, la marca y quién


def varios_valores(copias):
    return pack("<Q", 7) + contador(copias)


def alta(cosa, copia, numero):
    return pack("<QII", cosa, copia, numero)


def quitada(copia, numero):
    return pack("<II", copia, numero)
# endregion


def conjuntos(copias):
    """Mil cosas que se van cambiando de una en una."""
    azar, conjunto = Random(3), SinLapidas(0, copias)
    altas, quitadas = [], []
    puestas = list(range(VIVAS))
    for n in range(CAMBIOS):
        conjunto.copia = azar.randrange(copias)
        if n < VIVAS:
            conjunto.pon(n)
        else:
            sitio = azar.randrange(VIVAS)
            vieja, puestas[sitio] = puestas[sitio], n
            quitadas += [e for una, e in conjunto.puesto if una == vieja]
            conjunto.quita(vieja)
            conjunto.pon(n)
        altas.append((n, conjunto.copia, conjunto.visto[conjunto.copia]))
    con = [alta(*una) for una in altas] + [quitada(*e) for e in quitadas]
    sin = [alta(cosa, *e) for cosa, e in conjunto.puesto]
    sin.append(pack(f"<{copias}I", *conjunto.visto))
    return len(b"".join(con)), len(b"".join(sin))


print("copias                         3        30       300")
for nombre, tipo in (
    ("contador", contador), ("contador que resta", contador_que_resta),
    ("la última hora", ultima_hora), ("varios valores", varios_valores),
):
    fila = [len(tipo(copias)) for copias in (3, 30, 300)]
    print(f"{nombre:22}"
          + "".join(f"{n:10,}" for n in fila).replace(",", " "))
con, sin = zip(*(conjuntos(copias) for copias in (3, 30, 300)))
for nombre, fila in ("mil cosas, con lápidas", con), ("y sin ellas", sin):
    print(f"{nombre:22}"
          + "".join(f"{n:10,}" for n in fila).replace(",", " "))
