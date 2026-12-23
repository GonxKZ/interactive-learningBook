"""El mismo silencio, por cinco motivos."""

import socket
import sqlite3
import subprocess
import sys
from time import sleep

MOTIVOS = ("se pierde la petición", "muere antes de vender",
           "muere después de vender", "se pierde la respuesta",
           "va muy despacio")


# region: compra
def compra(puerto):
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as enchufe:
        enchufe.settimeout(0.3)
        enchufe.sendto(b"ana", ("127.0.0.1", puerto))
        try:
            return enchufe.recv(100).decode()
        except TimeoutError:
            return "no contesta"
# endregion


def vendidas():
    with sqlite3.connect("ventas.db") as base:
        return base.execute("SELECT count(*) FROM entradas").fetchone()[0]


with sqlite3.connect("ventas.db") as base:
    base.execute("CREATE TABLE entradas (nombre TEXT)")

ventas = []
for puerto, motivo in enumerate(("nada", *MOTIVOS), 7000):
    antes = vendidas()
    servidor = subprocess.Popen(
        [sys.executable, "servidor.py", motivo, str(puerto)],
        stdout=subprocess.PIPE, text=True)
    servidor.stdout.readline()
    visto = compra(puerto)
    enseguida = vendidas() - antes
    sleep(0.6)
    servidor.kill()
    servidor.wait()
    ventas.append((motivo, visto, enseguida, vendidas() - antes))

if sys.argv[1:] == ["cliente"]:
    for n, (_, visto, *_) in enumerate(ventas[1:], 1):
        print(f"compra {n}: {visto}")
else:
    print(f"{'':25}{'el cliente ve':15}vendidas   un rato después")
    for motivo, visto, enseguida, luego in ventas:
        print(f"{motivo:25}{visto:15}{enseguida:8}   {luego:15}")
