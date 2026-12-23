import sqlite3


def conecta():
    # Sin transacciones automáticas: las abrimos y cerramos nosotros.
    return sqlite3.connect("hospital.db", isolation_level=None, timeout=0)


conexion = conecta()
conexion.executescript("""
    PRAGMA journal_mode = WAL;
    CREATE TABLE medicos (nombre TEXT PRIMARY KEY, guardia INTEGER);
    INSERT INTO medicos VALUES ('Alba', 1), ('Bruno', 1);
""")


# region: libra
def libra(sesion, quien):
    """Los pasos de una petición. Se detiene detrás de cada uno."""
    sesion.execute("BEGIN")
    (quedan,), = sesion.execute(
        "SELECT count(*) FROM medicos WHERE guardia = 1")
    yield f"{quien} ve a {quedan} de guardia"
    if quedan >= 2:
        sesion.execute(
            "UPDATE medicos SET guardia = 0 WHERE nombre = ?", (quien,))
        yield f"{quien} deja la guardia"
    sesion.execute("COMMIT")
    yield f"{quien} confirma"
# endregion


sesiones = {"Alba": conecta(), "Bruno": conecta()}
pasos = {quien: libra(sesion, quien) for quien, sesion in sesiones.items()}
for quien in "Alba", "Bruno", "Alba", "Alba", "Bruno":
    try:
        print(next(pasos[quien]))
    except sqlite3.OperationalError as error:
        print(f"{quien} no puede: {error} ({error.sqlite_errorname})")

print("Bruno abandona y vuelve a empezar")
sesiones["Bruno"].execute("ROLLBACK")
for hecho in libra(sesiones["Bruno"], "Bruno"):
    print(hecho)
