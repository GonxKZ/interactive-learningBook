"""Copiar la base de datos y comprobar la copia abriéndola."""

import shutil
import sqlite3
import tempfile
from pathlib import Path


def pedidos(archivo):
    base = sqlite3.connect(archivo)
    try:
        sana, = base.execute("PRAGMA integrity_check").fetchone()
        cuantos, = base.execute("SELECT count(*) FROM pedidos").fetchone()
        ultimo, = base.execute("SELECT max(id) FROM pedidos").fetchone()
        return sana, cuantos, ultimo
    finally:
        base.close()


# region: copias
def con_cp(base, original, copia):
    shutil.copy(original, copia)


def preguntando(base, original, copia):
    destino = sqlite3.connect(copia)
    base.backup(destino)
    destino.close()
# endregion


with tempfile.TemporaryDirectory() as carpeta:
    original = Path(carpeta, "tienda.db")
    base = sqlite3.connect(original)
    base.execute("PRAGMA journal_mode = WAL")
    # region: escribe
    base.execute("CREATE TABLE pedidos (id INTEGER PRIMARY KEY, que TEXT)")
    base.executemany("INSERT INTO pedidos (que) VALUES (?)",
                     [("libro",)] * 9_000)
    base.commit()
    base.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    base.executemany("INSERT INTO pedidos (que) VALUES (?)",
                     [("taza",)] * 500)
    base.commit()                        # confirmados, y todavía en el diario
    # endregion
    print(f"{'':22}{'bytes':>8}  revisión  pedidos  el último")
    for nombre, copiar in (("copiando el archivo", con_cp),
                           ("con la orden de copia", preguntando)):
        copia = Path(carpeta, "copia.db")
        copia.unlink(missing_ok=True)
        copiar(base, original, copia)
        sana, cuantos, ultimo = pedidos(copia)
        print(f"{nombre:22}{copia.stat().st_size:8}  {sana:8}"
              f"{cuantos:9}{ultimo:11}")
    base.close()
