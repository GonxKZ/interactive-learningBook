"""Dar puntos por cada reserva, aunque el aviso llegue dos veces."""

import sqlite3
from contextlib import closing


# region: consumidor
def da_puntos(db, numero, quien):
    """La clave del aviso y los puntos, en la misma transacción."""
    with db:
        nuevo = db.execute("INSERT OR IGNORE INTO visto VALUES (?)",
                           (numero,)).rowcount
        if nuevo:
            db.execute("UPDATE puntos SET hay = hay + 100"
                       " WHERE quien = ?", (quien,))
# endregion


# region: prueba
AVISOS = [(1, "ana"), (2, "bea"), (3, "ana")]


def termina_igual(orden):
    """Los tres avisos, repetidos y cambiados de sitio como toque."""
    with closing(sqlite3.connect(":memory:")) as db:
        db.execute("CREATE TABLE visto (numero INTEGER PRIMARY KEY)")
        db.execute("CREATE TABLE puntos (quien TEXT, hay INTEGER)")
        db.execute("INSERT INTO puntos VALUES ('ana', 0), ('bea', 0)")
        for aviso in orden:
            da_puntos(db, *aviso)
        return dict(db.execute("SELECT * FROM puntos")) == {"ana": 200,
                                                           "bea": 100}
# endregion


def llegadas(quedan):
    """Todos los órdenes en que pueden llegar si cada uno lo hace dos veces."""
    if not quedan:
        yield ()
    for aviso in sorted(set(quedan)):
        resto = list(quedan)
        resto.remove(aviso)
        for sigue in llegadas(resto):
            yield (aviso, *sigue)


todas = list(llegadas(AVISOS * 2))
print(sum(map(termina_igual, todas)), "de", len(todas), "acaban igual")
