"""Una petición que pasa por cinco servicios, y su árbol."""

import sys
from collections import defaultdict

from trazas import a_la_vez, apuntes, llamar, pasa


# region: servicios
def pedir():
    pasa(2)
    a_la_vez(lambda: llamar("B", buscar), lambda: llamar("C", ficha))
    pasa(3)


def buscar():
    pasa(30)


def ficha():
    pasa(4)
    llamar("D", texto)
    llamar("E", foto)
    pasa(2)


def texto():
    pasa(9)


def foto():
    pasa(21)
# endregion


def a_pelo():
    """Los apuntes de todas las máquinas, por la hora que pone en cada uno."""
    for uno in sorted(apuntes, key=lambda uno: uno["hora"]):
        print(f"{uno['hora']:5.0f}  {uno['maquina']} {uno['suceso']:9}"
              f"{uno['nombre']}")


# region: arbol
def junta():
    """Una traza es una fila, y cada tramo, una columna."""
    trazas = defaultdict(dict)
    for uno in apuntes:
        tramo = trazas[uno["traza"]].setdefault(uno["tramo"], dict(uno))
        tramo[uno["suceso"]] = uno["hora"]
    return trazas


def corrige(tramos, tramo, adelanta=0):
    """Pasa las horas del servidor al reloj de quien lo ha llamado."""
    if "pide" in tramo:
        # Recibe después de que pidan y contesta antes de que lo tengan.
        como_poco = tramo["contesta"] - tramo["tiene"]
        como_mucho = tramo["recibe"] - tramo["pide"]
        tramo["pide"] -= adelanta
        tramo["tiene"] -= adelanta
        adelanta += (como_poco + como_mucho) / 2
    tramo["recibe"] -= adelanta
    tramo["contesta"] -= adelanta
    for hijo in tramos.values():
        if hijo["padre"] == tramo["tramo"]:
            corrige(tramos, hijo, adelanta)
# endregion


# region: critico
def critico(tramos, tramo):
    """Desde el final hacia atrás, a quién se estaba esperando."""
    camino, hasta = {tramo["tramo"]}, tramo["contesta"]
    hijos = [h for h in tramos.values() if h["padre"] == tramo["tramo"]]
    for hijo in sorted(hijos, key=lambda h: -h["tiene"]):
        if hijo["tiene"] <= hasta:
            camino |= critico(tramos, hijo)
            hasta = hijo["pide"]
    return camino
# endregion


def pinta(tramos, tramo, camino, nivel=0):
    empieza, dura = tramo["recibe"], tramo["contesta"] - tramo["recibe"]
    raya = " " * round(empieza / 2) + "=" * round(dura / 2)
    marca = "*" if tramo["tramo"] in camino else " "
    print(f"{marca} {'  ' * nivel + tramo['nombre']:14}{empieza:4.0f}"
          f"{dura:5.0f}  {raya}")
    for hijo in tramos.values():
        if hijo["padre"] == tramo["tramo"]:
            pinta(tramos, hijo, camino, nivel + 1)


llamar("A", pedir)
if sys.argv[1] == "apuntes":
    a_pelo()
else:
    for traza, tramos in junta().items():
        raiz = next(t for t in tramos.values() if t["padre"] is None)
        corrige(tramos, raiz)
        print(f"traza {traza:016x}, {len(tramos)} tramos")
        print("  tramo       empieza dura")
        pinta(tramos, raiz, critico(tramos, raiz))
