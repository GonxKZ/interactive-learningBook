# El armamento de 5000 naves, primero en una tabla y luego en tres.
import sqlite3

db = sqlite3.connect(":memory:")
DANO = {"láser": 12, "misil": 50, "ráfaga": 4}
MODELOS = ["halcón", "ballena", "avispa"]

db.execute("CREATE TABLE junta (nave, modelo, hueco, clase, dano)")
for nave in range(5000):
    for hueco in range(1 + nave % 4):
        clase = list(DANO)[(nave + hueco) % 3]
        modelo = MODELOS[nave % 3]
        fila = (nave, modelo, hueco, clase, DANO[clase])
        db.execute("INSERT INTO junta VALUES (?, ?, ?, ?, ?)", fila)

# region: tres
db.executescript("""
    CREATE TABLE naves   (nave PRIMARY KEY, modelo);
    CREATE TABLE canones (nave, hueco, clase, PRIMARY KEY (nave, hueco));
    CREATE TABLE clases  (clase PRIMARY KEY, dano);

    INSERT INTO naves   SELECT DISTINCT nave, modelo FROM junta;
    INSERT INTO canones SELECT nave, hueco, clase FROM junta;
    INSERT INTO clases  SELECT DISTINCT clase, dano FROM junta;
""")
# endregion


def uno(orden):
    return db.execute(orden).fetchone()[0]


def ensena(tabla):
    cursor = db.execute(f"SELECT * FROM {tabla} LIMIT 4")
    print(f"{tabla}, {uno(f'SELECT count(*) FROM {tabla}')} filas")
    print("  " + "".join(f"{c[0]:<9}" for c in cursor.description))
    for fila in cursor:
        print("  " + "".join(f"{valor!s:<9}" for valor in fila))


for tabla in ("junta", "naves", "canones", "clases"):
    ensena(tabla)

# region: cambia
print("\nEl láser pasa a hacer 15 de daño. Filas que hay que cambiar:")
for tabla in ("junta", "clases"):
    orden = f"UPDATE {tabla} SET dano = 15 WHERE clase = 'láser'"
    print(f"  en {tabla}: {db.execute(orden).rowcount}")
# endregion

# Las tres dicen lo mismo que la primera.
distintas = uno("""
    SELECT count(*) FROM junta LEFT JOIN (
        SELECT * FROM canones JOIN naves USING (nave) JOIN clases USING (clase)
    ) AS otra USING (nave, hueco, modelo, clase, dano)
    WHERE otra.nave IS NULL""")
print(f"\nfilas que dirían otra cosa: {distintas}")
