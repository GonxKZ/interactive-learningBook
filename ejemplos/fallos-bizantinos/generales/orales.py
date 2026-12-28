"""El algoritmo de los mensajes orales, con traidores que pueden decir lo
que quieran a cada uno, y la cuenta de los mensajes que se mandan."""

import sys
from itertools import combinations, product
from random import Random

ORDENES = "atacar", "retirada"


# region: om
def mayoria(oidas):
    return max(ORDENES, key=lambda orden: (oidas.count(orden),
                                           orden == "retirada"))


def reparte(m, manda, orden, tenientes, dice):
    """Lo que acaba creyendo cada teniente que ha ordenado `manda`."""
    recibe = {uno: dice(manda, uno, orden) for uno in tenientes}
    if m == 0:
        return recibe
    oidas = {uno: [recibe[uno]] for uno in tenientes}
    for uno in tenientes:                   # cada uno hace de comandante
        otros = [otro for otro in tenientes if otro != uno]
        cree = reparte(m - 1, uno, recibe[uno], otros, dice)
        for otro in otros:
            oidas[otro].append(cree[otro])
    return {uno: mayoria(oidas[uno]) for uno in tenientes}
# endregion


def acaban_bien(generales, m, traidores, dice):
    orden = "atacar"
    cree = reparte(m, 0, orden, range(1, generales), dice)
    leales = {cree[uno] for uno in cree if uno not in traidores}
    if 0 in traidores:
        return len(leales) <= 1
    return leales <= {orden}


def todas_las_mentiras(generales, m, traidores):
    """Cada mensaje de un traidor se prueba con las dos órdenes."""
    def cuantos():
        veces = []

        def dice(de, a, orden):
            if de in traidores:
                veces.append(de)
            return orden
        reparte(m, 0, "atacar", range(1, generales), dice)
        return len(veces)
    for mentiras in product(ORDENES, repeat=cuantos()):
        siguiente = iter(mentiras)
        yield lambda de, a, orden, siguiente=siguiente: (
            next(siguiente) if de in traidores else orden)


def al_azar(traidores, veces):
    for semilla in range(veces):
        azar = Random(semilla)
        yield lambda de, a, orden, azar=azar: (
            azar.choice(ORDENES) if de in traidores else orden)


def prueba(generales, m, veces=None):
    historias = malas = 0
    for traidores in combinations(range(generales), m):
        for dice in (todas_las_mentiras(generales, m, traidores)
                     if veces is None else al_azar(traidores, veces)):
            historias += 1
            malas += not acaban_bien(generales, m, traidores, dice)
    print(f"{generales:6}{m:10}{historias:12}{malas:12}"
          f"   {'todas' if veces is None else 'al azar'}")


def cuesta(m):
    cuenta = 0

    def dice(de, a, orden):
        nonlocal cuenta
        cuenta += 1
        return orden
    reparte(m, 0, "atacar", range(1, 3 * m + 1), dice)
    return cuenta


if sys.argv[1] == "prueba":
    print("generales  traidores  historias  salen mal")
    prueba(3, 1)
    prueba(4, 1)
    prueba(6, 2, 500)
    prueba(7, 2, 500)
else:
    print("traidores  generales    mensajes")
    for m in range(1, 5):
        print(f"{m:9}{3 * m + 1:11}{cuesta(m):12}")
