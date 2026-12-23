"""Los puntos de una viajera, guardados como lo que le ha ido pasando."""

import json
import os
import sqlite3
from contextlib import closing

ARCHIVO = "puntos.db"


# region: guarda
def crea(db):
    db.execute("CREATE TABLE evento (quien TEXT, numero INTEGER, datos TEXT,"
               " PRIMARY KEY (quien, numero)) WITHOUT ROWID")


def guarda(db, quien, numero, **datos):
    """Solo se añade. Si ese número ya está, otro se ha adelantado."""
    with db:
        db.execute("INSERT INTO evento VALUES (?, ?, ?)",
                   (quien, numero, json.dumps(datos)))


def eventos(db, quien, desde=0):
    for numero, datos in db.execute(
            "SELECT numero, datos FROM evento"
            " WHERE quien = ? AND numero > ? ORDER BY numero", (quien, desde)):
        yield numero, json.loads(datos)
# endregion


# region: aplica
def aplica(puntos, evento):
    """El estado siguiente. No escribe nada ni pregunta nada a nadie."""
    match evento:
        case {"tipo": "vuela", "km": km}:
            return puntos + km // 10
        case {"tipo": "canjea", "puntos": gastados}:
            return puntos - gastados
        case {"tipo": "corrige", "puntos": cuantos}:
            return puntos + cuantos


def reconstruye(lista):
    puntos = 0
    for evento in lista:
        puntos = aplica(puntos, evento)
    return puntos
# endregion


# region: vale-desde
def vale_desde(evento, lista):
    """Una corrección vale desde el día de lo que corrige."""
    if "corrige" in evento:
        return lista[evento["corrige"] - 1]["dia"]
    return evento["dia"]
# endregion


def del_principio():
    if os.path.exists(ARCHIVO):
        os.remove(ARCHIVO)
    db = sqlite3.connect(ARCHIVO)
    crea(db)
    return db


HISTORIA = [
    {"tipo": "vuela", "dia": "2026-01-12", "km": 9500, "vuelo": "EX3520"},
    {"tipo": "vuela", "dia": "2026-02-03", "km": 1200, "vuelo": "EX1044"},
    {"tipo": "canjea", "dia": "2026-02-20", "puntos": 600},
    {"tipo": "vuela", "dia": "2026-03-15", "km": 9500, "vuelo": "EX3521"},
]


def cuenta_su_vida():
    with closing(del_principio()) as db:
        for numero, evento in enumerate(HISTORIA, 1):
            guarda(db, "ana", numero, **evento)
        # region: preguntas
        lista = [evento for _, evento in eventos(db, "ana")]
        print("ahora", reconstruye(lista))
        marzo = [e for e in lista if e["dia"] < "2026-03-01"]
        print("el 1 de marzo", reconstruye(marzo))
        # endregion

        # El vuelo del 3 de febrero no lo cogió. Se cancela con otro evento.
        guarda(db, "ana", 5, tipo="corrige", dia="2026-04-01", puntos=-120,
               corrige=2, motivo="no era suyo")
        lista = [evento for _, evento in eventos(db, "ana")]
        print("corregido", reconstruye(lista))
        creiamos = [e for e in lista if e["dia"] < "2026-03-01"]
        print("lo que creíamos el 1 de marzo", reconstruye(creiamos))
        tenia = [e for e in lista if vale_desde(e, lista) < "2026-03-01"]
        print("lo que tenía el 1 de marzo", reconstruye(tenia))


def dos_a_la_vez():
    # region: a-la-vez
    with closing(del_principio()) as db:
        guarda(db, "ana", 1, tipo="vuela", km=9500)
        lista = list(eventos(db, "ana"))
        ultimo = lista[-1][0]
        tiene = reconstruye(evento for _, evento in lista)
        for ventanilla in "A", "B":          # las dos han leído lo mismo
            try:
                assert tiene >= 600
                guarda(db, "ana", ultimo + 1, tipo="canjea", puntos=600)
                print(ventanilla, "canjea 600")
            except sqlite3.IntegrityError:
                print(ventanilla, "llega tarde, y tiene que volver a leer")
        print("quedan", reconstruye(e for _, e in eventos(db, "ana")))
    # endregion


if __name__ == "__main__":
    cuenta_su_vida()
    dos_a_la_vez()
    os.remove(ARCHIVO)
