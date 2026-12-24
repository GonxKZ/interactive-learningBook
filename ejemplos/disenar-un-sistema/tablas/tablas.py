"""La página de una foto, con los datos en su sitio y con los datos
repetidos."""

import sqlite3

base = sqlite3.connect(":memory:")
pasos = 0


def cuenta():
    global pasos
    pasos += 1


# region: tablas
base.executescript("""
    create table personas (id integer primary key, nombre text);
    create table fotos (id integer primary key, titulo text,
                        persona integer references personas);
    create table gustan (foto integer, persona integer,
                         primary key (foto, persona)) without rowid;
    -- Todo lo que hace falta para enseñar una, en una fila.
    create table paginas (foto integer primary key, titulo text,
                          persona integer, nombre text, gustan integer);
    create index de_quien on paginas (persona);
""")
# endregion

PERSONAS, FOTOS, GUSTAN = 1000, 40, 300
base.executemany("insert into personas values (?, ?)",
                 ((n, f"persona {n}") for n in range(PERSONAS)))
base.executemany("insert into fotos values (?, ?, ?)",
                 ((n, f"foto {n}", n % PERSONAS)
                  for n in range(PERSONAS * FOTOS)))
base.executemany("insert into gustan values (?, ?)",
                 ((7, n) for n in range(GUSTAN)))
base.execute("""
    insert into paginas
    select f.id, titulo, p.id, nombre,
           (select count(*) from gustan where foto = f.id)
    from fotos f join personas p on p.id = f.persona
""")


# region: pide
EN_SU_SITIO = """
    select titulo, nombre, (select count(*) from gustan where foto = f.id)
    from fotos f join personas p on p.id = f.persona where f.id = 7
"""
REPETIDO = "select titulo, nombre, gustan from paginas where foto = 7"
# endregion

SU_NOMBRE = "update personas set nombre = 'Ana' where id = 7"
EN_TODAS = "update paginas set nombre = 'Ana' where persona = 7"


def instrucciones(orden):
    """Las que ejecuta la máquina virtual de SQLite."""
    global pasos
    pasos = 0
    base.set_progress_handler(cuenta, 1)
    filas = base.execute(orden).fetchall()
    base.set_progress_handler(None, 1)
    return pasos, filas


for nombre, orden in (("en su sitio", EN_SU_SITIO), ("repetido", REPETIDO)):
    cuantas, filas = instrucciones(orden)
    print(f"{nombre:12}{filas[0]}  {cuantas:5} instrucciones")
for nombre, orden in ("en su sitio", SU_NOMBRE), ("repetido", EN_TODAS):
    print(f"cambiar el nombre, {nombre:12}"
          f"{base.execute(orden).rowcount:3} filas")
