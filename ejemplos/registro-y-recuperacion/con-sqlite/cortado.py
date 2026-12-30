import os
import signal
import sqlite3
import sys

MODO = sys.argv[1]
MEDIR = "SELECT count(*), sum(saldo) FROM cuentas"


def archivos(cuando):
    print(cuando)
    for nombre in sorted(os.listdir(".")):
        if nombre.startswith("banco.db"):
            print(f"  {nombre:17} {os.path.getsize(nombre):7} bytes")


base = sqlite3.connect("banco.db", isolation_level=None)
print("de fábrica:", *base.execute("PRAGMA journal_mode").fetchone())
base.execute(f"PRAGMA journal_mode = {MODO}")
base.executescript("""
    CREATE TABLE cuentas (
        id INTEGER PRIMARY KEY, saldo INTEGER, nota TEXT);
    WITH RECURSIVE n(i) AS (VALUES (1) UNION ALL SELECT i + 1 FROM n
                            WHERE i < 2000)
    INSERT INTO cuentas SELECT i, 100, printf('%0100d', i) FROM n;
""")
base.close()

sys.stdout.flush()
if (hijo := os.fork()) == 0:
    base = sqlite3.connect("banco.db", isolation_level=None)
    base.execute("PRAGMA cache_size = 10")  # diez páginas, a robar
    base.execute("BEGIN")
    base.execute("UPDATE cuentas SET saldo = saldo - 1")
    archivos("a mitad de la transacción")
    sys.stdout.flush()
    os.kill(os.getpid(), signal.SIGKILL)

os.waitpid(hijo, 0)
base = sqlite3.connect("banco.db", isolation_level=None)
print("al volver: {} cuentas que suman {}".format(
    *base.execute(MEDIR).fetchone()))
archivos("después")
