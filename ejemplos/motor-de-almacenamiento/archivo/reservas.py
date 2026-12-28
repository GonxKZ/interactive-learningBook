"""Un millón de reservas de avión en un archivo de SQLite."""

import os
import random
import sqlite3
import sys

FILAS = int(sys.argv[1]) if len(sys.argv) > 1 else 1_000_000
NOMBRES = ("Ana Bea Carla Dani Elena Fran Gloria Hugo Irene Javi Karim Lucía "
           "Marta Nuria Olga Pablo Quique Rosa Sara Teo Uxía Vera").split()
APELLIDOS = ("Alonso Blanco Castro Díaz Esteban Ferrer Gil Herrero Ibáñez "
             "Jiménez Lara Molina Navarro Ortiz Pardo Ramos Soler Torres "
             "Urrutia Vidal Yuste Zamora").split()
azar = random.Random(7)

# Doscientos asientos en cada vuelo. Se reservan sin ningún orden.
asientos = [(f"EX{1000 + n // 200}", f"{n % 200 // 6 + 1}{'ABCDEF'[n % 6]}")
            for n in range(FILAS)]
azar.shuffle(asientos)

if os.path.exists("reservas.db"):
    os.remove("reservas.db")
base = sqlite3.connect("reservas.db")
# region: tabla
base.execute("""CREATE TABLE reservas (
    id INTEGER PRIMARY KEY, vuelo TEXT, asiento TEXT,
    pasajero TEXT, comida TEXT)""")
# endregion
with base:
    base.executemany(
        "INSERT INTO reservas VALUES (?, ?, ?, ?, ?)",
        ((n, *vuelo_y_asiento,
          f"{azar.choice(NOMBRES)} {azar.choice(APELLIDOS)}",
          azar.choice((None, None, None, "vegana", "sin gluten")))
         for n, vuelo_y_asiento in enumerate(asientos, 1)))
    base.execute("CREATE INDEX por_vuelo ON reservas (vuelo)")
base.close()
paginas = os.path.getsize("reservas.db") // 4096
print(f"{FILAS} reservas en {paginas} páginas de 4096 bytes")
