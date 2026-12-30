"""Los mismos cinco motivos, y un cliente que insiste sin miedo."""

import socket
import sqlite3
import subprocess
import sys
from uuid import uuid4

from motivos import MOTIVOS


def enciende(motivo, puerto):
    servidor = subprocess.Popen(
        [sys.executable, "con_nombre.py", motivo, str(puerto)],
        stdout=subprocess.PIPE, text=True)
    servidor.stdout.readline()
    return servidor


# region: insiste
def compra(puerto, nombre, cada_vez):
    """Repite la misma petición, con el mismo identificador."""
    peticion = f"{uuid4()} {nombre}".encode()
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as enchufe:
        enchufe.settimeout(0.3)
        for intento in range(1, 10):
            enchufe.sendto(peticion, ("127.0.0.1", puerto))
            try:
                return enchufe.recv(100).decode(), intento
            except TimeoutError:
                cada_vez()
    return "no contesta", intento
# endregion


with sqlite3.connect("ventas.db") as base:
    base.execute("CREATE TABLE entradas"
                 " (identificador TEXT PRIMARY KEY, nombre TEXT)")

print(f"{'':25}{'el cliente ve':15}vendidas")
for puerto, motivo in enumerate(MOTIVOS, 7100):
    servidor = enciende(motivo, puerto)

    def lo_levantan():
        """Si el servidor ha muerto, alguien lo vuelve a encender."""
        global servidor
        if servidor.poll() is not None:
            servidor = enciende("nada", puerto)

    visto, _ = compra(puerto, f"n{puerto}", lo_levantan)
    servidor.kill()
    servidor.wait()
    with sqlite3.connect("ventas.db") as base:
        vendidas, = base.execute("SELECT count(*) FROM entradas WHERE"
                                 " nombre = ?", (f"n{puerto}",)).fetchone()
    print(f"{motivo:25}{visto:15}{vendidas:8}")
