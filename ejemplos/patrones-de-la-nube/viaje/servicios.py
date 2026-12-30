"""Servicios que solo conocen su propia base de datos."""

import sqlite3
from contextlib import closing

from corte import aqui_se_puede_cortar


class NoSePuede(Exception):
    pass


# region: servicio
class Servicio:
    def __init__(self, nombre, hay, con_clave=True):
        self.archivo, self.con_clave = f"{nombre}.db", con_clave
        with closing(sqlite3.connect(self.archivo)) as db, db:
            db.execute("CREATE TABLE cuenta (hay INTEGER)")
            db.execute("INSERT INTO cuenta VALUES (?)", (hay,))
            db.execute("CREATE TABLE hecho (clave TEXT PRIMARY KEY)")

    def cambia(self, clave, cuanto):
        with closing(sqlite3.connect(self.archivo)) as db, db:
            if self.con_clave:
                nueva = db.execute("INSERT OR IGNORE INTO hecho"
                                   " VALUES (?)", (clave,)).rowcount
                if not nueva:
                    return               # ya se hizo, y basta con decirlo
            if self.hay(db) + cuanto < 0:
                raise NoSePuede
            db.execute("UPDATE cuenta SET hay = hay + ?", (cuanto,))
        aqui_se_puede_cortar()
# endregion

    def hay(self, db=None):
        if db:
            return db.execute("SELECT hay FROM cuenta").fetchone()[0]
        with closing(sqlite3.connect(self.archivo)) as db:
            return self.hay(db)
