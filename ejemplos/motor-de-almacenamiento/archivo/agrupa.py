"""Las mismas reservas, guardadas por vuelo y por asiento."""

import os
import sqlite3

if os.path.exists("agrupadas.db"):
    os.remove("agrupadas.db")
base = sqlite3.connect("agrupadas.db")
base.execute("ATTACH 'reservas.db' AS otra")
# region: tabla
base.execute("""CREATE TABLE agrupadas (
    vuelo TEXT, asiento TEXT, pasajero TEXT, comida TEXT,
    PRIMARY KEY (vuelo, asiento)) WITHOUT ROWID""")
# endregion
with base:
    base.execute("""INSERT INTO agrupadas
        SELECT vuelo, asiento, pasajero, comida FROM otra.reservas
        ORDER BY vuelo, asiento""")
print(os.path.getsize("agrupadas.db") // 4096, "páginas")
