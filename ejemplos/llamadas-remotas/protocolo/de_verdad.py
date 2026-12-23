"""El mismo cliente y el mismo servidor, en dos procesos y por UDP."""

import os
import signal
import socket
import time
from functools import partial

from cabos import TaquillaLejos, despacha
from cliente import Cliente
from paquetes import a_bytes, de_bytes
from servidor import Servidor
from taquilla import Taquilla

DIRECCIONES = {"cliente": ("127.0.0.1", 7401),
               "servidor": ("127.0.0.1", 7402)}


# region: cable
class Cable:
    """Hace lo que hacía la red de mentira, con un enchufe."""

    def __init__(self, soy, apunta=False):
        self.enchufe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        self.enchufe.bind(DIRECCIONES[soy])
        self.apunta, self.alarmas = apunta, {}

    def manda(self, de, a, paquete):
        self.ensena(de, a_bytes(paquete))
        self.enchufe.sendto(a_bytes(paquete), DIRECCIONES[a])

    def alarma(self, de_quien, cuanto, hacer=None):
        self.alarmas.pop(de_quien, None)
        if cuanto is not None:
            self.alarmas[de_quien] = time.monotonic() + cuanto / 1000, hacer

    def paso(self):
        """Espera un paquete, o a que suene la primera alarma."""
        primera = min(self.alarmas, default=None,
                      key=lambda quien: self.alarmas[quien][0])
        plazo = None
        if primera is not None:
            plazo = max(1e-6, self.alarmas[primera][0] - time.monotonic())
        self.enchufe.settimeout(plazo)
        try:
            octetos, (_, puerto) = self.enchufe.recvfrom(2000)
        except TimeoutError:
            self.alarmas.pop(primera)[1]()
            return
        de = "cliente" if puerto == 7401 else "servidor"
        self.ensena(de, octetos)
        self.dueno.recibe(de_bytes(octetos), de)
# endregion

    def ensena(self, de, octetos):
        if self.apunta:
            print(de, len(octetos), "bytes")
            for i in range(0, len(octetos), 12):
                print("   ", octetos[i:i + 12].hex(" "))


cable = Cable("servidor")
if (hijo := os.fork()) == 0:
    servidor = cable.dueno = Servidor(cable, reloj=1000)
    servidor.exporta("Taquilla", partial(despacha, Taquilla()))
    while True:
        cable.paso()
cable.enchufe.close()
cable = Cable("cliente", apunta=True)
cliente = cable.dueno = Cliente(cable)
print("butaca", TaquillaLejos(cliente, (0, 1000)).compra("ana"))
os.kill(hijo, signal.SIGKILL)
os.waitpid(hijo, 0)
