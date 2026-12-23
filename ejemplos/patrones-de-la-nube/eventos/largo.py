"""Una cuenta con diez mil eventos: lo que ocupa y lo que cuesta leerla."""

import json
import os
import random
from contextlib import closing

from puntos import ARCHIVO, aplica, del_principio, eventos

CUANTOS, CADA = 10_000, 100
azar = random.Random(2005)


# region: instantanea
def con_instantanea(db, quien):
    """Empieza en la última foto, y solo aplica lo que ha pasado después."""
    hasta, puntos = db.execute(
        "SELECT numero, puntos FROM foto WHERE quien = ?"
        " ORDER BY numero DESC LIMIT 1", (quien,)).fetchone() or (0, 0)
    aplicados = 0
    for _, evento in eventos(db, quien, desde=hasta):
        puntos = aplica(puntos, evento)
        aplicados += 1
    return puntos, aplicados
# endregion


with closing(del_principio()) as db, db:
    db.execute("CREATE TABLE foto (quien TEXT, numero INTEGER,"
               " puntos INTEGER, PRIMARY KEY (quien, numero)) WITHOUT ROWID")
    puntos = 0
    for numero in range(1, CUANTOS + 1):
        if puntos > 5000 and azar.random() < 0.2:
            evento = {"tipo": "canjea", "puntos": azar.randrange(100, 5000, 100)}
        else:
            evento = {"tipo": "vuela", "km": azar.randrange(300, 12000)}
        puntos = aplica(puntos, evento)
        db.execute("INSERT INTO evento VALUES (?, ?, ?)",
                   ("ana", numero, json.dumps(evento)))
        if numero % CADA == 0 and numero < CUANTOS:
            db.execute("INSERT INTO foto VALUES (?, ?, ?)",
                       ("ana", numero, puntos))
    letras = db.execute("SELECT sum(length(datos)) FROM evento").fetchone()[0]
    print("los eventos ocupan", letras, "bytes, y los puntos,",
          len(str(puntos)))
    fotos = db.execute("SELECT count(*) FROM foto").fetchone()[0]
    con = con_instantanea(db, "ana")
    db.execute("DELETE FROM foto")
    sin = con_instantanea(db, "ana")
    assert sin[0] == con[0] == puntos
    print("sin instantáneas se aplican", sin[1])
    print(f"con una cada {CADA}, son {fotos} y se aplican", con[1])
os.remove(ARCHIVO)
