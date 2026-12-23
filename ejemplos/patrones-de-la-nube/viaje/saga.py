"""Una saga con un coordinador que apunta por dónde va."""

import sqlite3
from contextlib import closing

from corte import aqui_se_puede_cortar
from servicios import NoSePuede


# region: saga
class Saga:
    def __init__(self, nombre, pasos):
        self.nombre, self.pasos = nombre, pasos
        with closing(sqlite3.connect("sagas.db")) as db, db:
            db.execute("CREATE TABLE IF NOT EXISTS saga"
                       " (nombre TEXT PRIMARY KEY, dados INTEGER,"
                       " sentido TEXT)")
            db.execute("INSERT OR IGNORE INTO saga"
                       " VALUES (?, 0, 'adelante')", (nombre,))

    def sigue(self):
        dados, sentido = self.donde()
        while sentido == "adelante" and dados < len(self.pasos):
            servicio, cuanto = self.pasos[dados]
            try:
                servicio.cambia(f"{self.nombre}-T{dados + 1}", cuanto)
                dados += 1
            except NoSePuede:
                sentido = "atrás"
            self.apunta(dados, sentido)
        while sentido == "atrás" and dados > 0:
            servicio, cuanto = self.pasos[dados - 1]
            servicio.cambia(f"{self.nombre}-C{dados}", -cuanto)
            dados -= 1
            self.apunta(dados, sentido)
        return "hecha" if dados else "compensada"
# endregion

    def donde(self):
        with closing(sqlite3.connect("sagas.db")) as db:
            return db.execute("SELECT dados, sentido FROM saga"
                              " WHERE nombre = ?", (self.nombre,)).fetchone()

    def apunta(self, dados, sentido):
        with closing(sqlite3.connect("sagas.db")) as db, db:
            db.execute("UPDATE saga SET dados = ?, sentido = ?"
                       " WHERE nombre = ?", (dados, sentido, self.nombre))
        aqui_se_puede_cortar()
