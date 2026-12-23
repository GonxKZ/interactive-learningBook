"""Vender entradas sin venderlas dos veces, aunque se repita la petición."""

import json
import sqlite3
from contextlib import contextmanager


class Corte(Exception):
    """El servidor se ha muerto aquí."""


class OtraPeticion(Exception):
    """El identificador ya se usó, y pedía otra cosa."""


class Tienda:
    def __init__(self, archivo=":memory:"):
        self.base = sqlite3.connect(archivo, autocommit=True, timeout=30)
        self.base.executescript("""
            CREATE TABLE IF NOT EXISTS entradas (
                butaca INTEGER PRIMARY KEY, nombre TEXT,
                estado TEXT DEFAULT 'vendida');
            CREATE TABLE IF NOT EXISTS peticiones (
                cliente TEXT, identificador TEXT, pedia TEXT, butaca INTEGER,
                PRIMARY KEY (cliente, identificador));
        """)
        self.muere_en, self.pasos = None, 0

    def paso(self):
        self.pasos += 1
        if self.pasos == self.muere_en:
            raise Corte

    @contextmanager
    def todo_o_nada(self):
        self.base.execute("BEGIN IMMEDIATE")
        try:
            yield
            self.base.execute("COMMIT")
        except BaseException:
            self.base.execute("ROLLBACK")
            raise

    # region: compra
    def compra(self, cliente, identificador, nombre):
        """El identificador y la venta se guardan juntos, o ninguno."""
        pedia = json.dumps({"nombre": nombre})
        with self.todo_o_nada():
            antes = self.busca(cliente, identificador)
            if antes and antes[0] != pedia:
                raise OtraPeticion
            if antes:
                return self.entrada(antes[1])
            self.paso()
            butaca = self.vende(nombre)
            self.paso()
            self.apunta(cliente, identificador, pedia, butaca)
            self.paso()
        self.paso()
        return self.entrada(butaca)
    # endregion

    def busca(self, cliente, identificador):
        return self.base.execute(
            "SELECT pedia, butaca FROM peticiones"
            " WHERE cliente = ? AND identificador = ?",
            (cliente, identificador)).fetchone()

    def vende(self, nombre):
        return self.base.execute(
            "INSERT INTO entradas (nombre) VALUES (?)", (nombre,)).lastrowid

    def apunta(self, cliente, identificador, pedia, butaca):
        self.base.execute("INSERT INTO peticiones VALUES (?, ?, ?, ?)",
                          (cliente, identificador, pedia, butaca))

    def entrada(self, butaca):
        return self.base.execute("SELECT * FROM entradas WHERE butaca = ?",
                                 (butaca,)).fetchone()

    def vendidas(self):
        return self.base.execute(
            "SELECT count(*) FROM entradas").fetchone()[0]
