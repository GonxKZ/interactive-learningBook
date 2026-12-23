"""Guardar una reserva y contárselo a los demás, de tres maneras."""

import os
import sqlite3
from contextlib import closing

from corte import aqui_se_puede_cortar, cortando_en

RESERVAS = ["ana", "bea", "teo"]


def abre():
    return closing(sqlite3.connect("reservas.db"))


def publica(quien):
    """La cola de mensajes, que es de otro y tiene su propio disco."""
    with open("cola.txt", "a") as cola:
        cola.write(quien + "\n")
    aqui_se_puede_cortar()


# region: dos-sitios
def guarda_y_publica():
    for quien in RESERVAS:
        with abre() as db, db:
            db.execute("INSERT INTO reserva VALUES (?)", (quien,))
        aqui_se_puede_cortar()
        publica(quien)


def publica_y_guarda():
    for quien in RESERVAS:
        publica(quien)
        with abre() as db, db:
            db.execute("INSERT INTO reserva VALUES (?)", (quien,))
        aqui_se_puede_cortar()
# endregion


# region: bandeja
def con_bandeja():
    for quien in RESERVAS:
        with abre() as db, db:           # las dos filas o ninguna
            db.execute("INSERT INTO reserva VALUES (?)", (quien,))
            db.execute("INSERT INTO bandeja (mensaje) VALUES (?)",
                       (quien,))
        aqui_se_puede_cortar()
    reparte()


def reparte():
    """Otro proceso, que puede ir más tarde y arrancar las veces que haga falta."""
    with abre() as db:
        for numero, quien in db.execute(
                "SELECT numero, mensaje FROM bandeja ORDER BY numero").fetchall():
            publica(quien)
            with db:
                db.execute("DELETE FROM bandeja WHERE numero = ?", (numero,))
            aqui_se_puede_cortar()
# endregion


def de_cero():
    for archivo in "reservas.db", "cola.txt":
        if os.path.exists(archivo):
            os.remove(archivo)
    open("cola.txt", "w").close()
    with abre() as db, db:
        db.execute("CREATE TABLE reserva (quien TEXT PRIMARY KEY)")
        db.execute("CREATE TABLE bandeja"
                   " (numero INTEGER PRIMARY KEY AUTOINCREMENT, mensaje TEXT)")


print(f"{'':18}{'cortes':>8}{'calladas':>10}{'inventadas':>12}"
      f"{'repetidas':>11}")
for manera in guarda_y_publica, publica_y_guarda, con_bandeja:
    cortes = calladas = inventadas = repetidas = 0
    while True:
        de_cero()
        if not cortando_en(cortes + 1, manera):
            break
        cortes += 1
        reparte()                        # al volver, solo lo apuntado
        with abre() as db:
            hechas = {quien for (quien,) in db.execute("SELECT quien FROM reserva")}
        cola = open("cola.txt").read().split()
        calladas += not hechas <= set(cola)
        inventadas += not set(cola) <= hechas
        repetidas += len(cola) != len(set(cola))
    print(f"{manera.__name__:18}{cortes:8}{calladas:10}{inventadas:12}"
          f"{repetidas:11}")
os.remove("reservas.db")
os.remove("cola.txt")
