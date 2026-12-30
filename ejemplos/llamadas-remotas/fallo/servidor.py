"""Vende entradas por UDP. Se le puede decir cómo tiene que fallar."""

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
def atiende(nombre):
    if como == "muere antes de vender":
        muere()
    if como == "va muy despacio":
        sleep(0.6)
    with sqlite3.connect("ventas.db") as base:
        base.execute("INSERT INTO entradas VALUES (?)", (nombre,))
    if como == "muere después de vender":
        muere()
    return b"tuya"
# endregion


enchufe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
enchufe.bind(("127.0.0.1", puerto))
print("listo", flush=True)
while True:
    nombre, de = enchufe.recvfrom(100)
    if como != "se pierde la petición":
        respuesta = atiende(nombre.decode())
        if como != "se pierde la respuesta":
            enchufe.sendto(respuesta, de)
