"""Un modelo para escribir y otro para leer, cada uno en su archivo."""

import os
import sqlite3
from contextlib import closing

from puntos import ARCHIVO, del_principio, guarda

LEER = "lectura.db"


# region: proyecta
def proyecta(escritos, leidos):
    """Pone al día el modelo de leer. Se puede llamar las veces que sea."""
    with leidos:
        (visto,), = leidos.execute("SELECT numero FROM visto")
        for numero, ruta in escritos.execute(
                "SELECT numero, datos ->> 'ruta' FROM evento"
                " WHERE quien = 'compañía' AND numero > ? ORDER BY numero",
                (visto,)):
            leidos.execute(
                "INSERT INTO ventas VALUES (?, 1) ON CONFLICT (ruta)"
                " DO UPDATE SET billetes = billetes + 1", (ruta,))
            leidos.execute("UPDATE visto SET numero = ?", (numero,))
# endregion


def ventas(leidos):
    return dict(leidos.execute("SELECT * FROM ventas ORDER BY ruta"))


# region: espera
def ventas_desde(leidos, numero, espera):
    """Lee cuando el modelo ya ha visto el evento que uno acaba de escribir."""
    while leidos.execute("SELECT numero FROM visto").fetchone()[0] < numero:
        espera()
    return ventas(leidos)
# endregion


def modelo_vacio():
    if os.path.exists(LEER):
        os.remove(LEER)
    leidos = sqlite3.connect(LEER)
    with leidos:
        leidos.execute("CREATE TABLE ventas (ruta TEXT PRIMARY KEY,"
                       " billetes INTEGER)")
        leidos.execute("CREATE TABLE visto (numero INTEGER)")
        leidos.execute("INSERT INTO visto VALUES (0)")
    return leidos


if __name__ == "__main__":
    with closing(del_principio()) as escritos, \
            closing(modelo_vacio()) as leidos:
        rutas = ["Madrid-Lima", "Vigo-Bilbao", "Madrid-Lima"]
        for numero, ruta in enumerate(rutas, 1):
            guarda(escritos, "compañía", numero, tipo="vende", ruta=ruta)
        proyecta(escritos, leidos)
        proyecta(escritos, leidos)           # repetido, y no pasa nada
        print("al día      ", ventas(leidos))

        guarda(escritos, "compañía", 4, tipo="vende", ruta="Vigo-Bilbao")
        print("recién leído", ventas(leidos))
        print("esperando   ", ventas_desde(
            leidos, 4, lambda: proyecta(escritos, leidos)))
    os.remove(ARCHIVO)
    os.remove(LEER)
