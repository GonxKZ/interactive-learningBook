"""El mismo servidor, y ahora cada petición trae su identificador."""

import os
import signal
import socket
import sqlite3
import sys
from time import sleep

como, puerto = sys.argv[1], int(sys.argv[2])


def muere():
    os.kill(os.getpid(), signal.SIGKILL)


# region: atiende
def atiende(identificador, nombre):
    if como == "muere antes de vender":
        muere()
    if como == "va muy despacio":
        sleep(0.6)
    with sqlite3.connect("ventas.db") as base:
        base.execute("INSERT OR IGNORE INTO entradas VALUES (?, ?)",
                     (identificador, nombre))
    if como == "muere después de vender":
        muere()
    return b"tuya"
# endregion


enchufe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
enchufe.bind(("127.0.0.1", puerto))
print("listo", flush=True)
while True:
    paquete, de = enchufe.recvfrom(100)
    if como != "se pierde la petición":
        respuesta = atiende(*paquete.decode().split())
        if como != "se pierde la respuesta":
            enchufe.sendto(respuesta, de)
    como = "nada"  # solo falla la primera vez
