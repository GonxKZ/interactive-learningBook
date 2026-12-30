"""Un consumidor que se cae a la mitad, con tres maneras de apuntar por dónde va."""

import sqlite3
import sys
from itertools import count

from registro import llena

particion, sitios = llena("ventas-0", cuantos=10)


class SeCae(Exception):
    pass


def reparto(turno):
    """Se cae al tratar el cuarto mensaje, la primera vez."""
    if turno == 3:
        raise SeCae


base = sqlite3.connect("tienda.db", isolation_level=None)
base.execute("CREATE TABLE cobros (venta TEXT)")
base.execute("CREATE TABLE por_donde_va (sitio INTEGER)")
base.execute("INSERT INTO por_donde_va VALUES (0)")


def cobra(texto):
    base.execute("INSERT INTO cobros VALUES (?)", (texto,))


def apunta(sitio):
    base.execute("UPDATE por_donde_va SET sitio = ?", (sitio,))


# region: antes
def apuntar_antes(mensajes, siguiente, turno):
    apunta(siguiente)
    for _, texto in mensajes:
        reparto(next(turno))
        cobra(texto)
# endregion


# region: despues
def apuntar_despues(mensajes, siguiente, turno):
    for _, texto in mensajes:
        reparto(next(turno))
        cobra(texto)
    apunta(siguiente)
# endregion


# region: juntos
def apuntar_junto(mensajes, siguiente, turno):
    base.execute("BEGIN")
    try:
        apuntar_despues(mensajes, siguiente, turno)
    except SeCae:
        base.execute("ROLLBACK")
        raise
    base.execute("COMMIT")
# endregion


maneras = {"antes": apuntar_antes, "despues": apuntar_despues, "juntos": apuntar_junto}
trata, turno, final = maneras[sys.argv[1]], count(), sitios[-1]
while True:
    (sitio,) = base.execute("SELECT sitio FROM por_donde_va").fetchone()
    if sitio > final:
        break
    mensajes, siguiente = particion.lee(sitio, como_mucho=130)
    try:
        trata(mensajes, siguiente, turno)
    except SeCae:
        (sitio,) = base.execute("SELECT sitio FROM por_donde_va").fetchone()
        print(f"se cae con {len(mensajes)} mensajes en la mano, y vuelve por el {sitio}")

cobros = [int(texto.split()[1][:-1]) for (texto,) in base.execute("SELECT venta FROM cobros")]
print("ventas cobradas:", *cobros)
print("sin cobrar:", *(sorted(set(range(10)) - set(cobros)) or ["ninguna"]))
print("cobradas dos veces:", *(sorted({c for c in cobros if cobros.count(c) > 1}) or ["ninguna"]))
