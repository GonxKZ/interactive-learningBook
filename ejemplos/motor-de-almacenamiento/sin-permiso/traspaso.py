"""Pasa 30 de una cuenta a otra, y se apaga a la mitad."""

import mmap
import os
import signal
from struct import pack, unpack_from

PAGINA = 4096
ANA, BEA = 0, PAGINA                # cada cuenta, en una página


def saldo(bytes_, donde):
    return unpack_from("<i", bytes_, donde)[0]


def se_apaga():
    os.kill(os.getpid(), signal.SIGKILL)


# region: maneras
def con_el_mapa(archivo):
    """El archivo se ve como si fuera memoria."""
    mapa = mmap.mmap(archivo, 2 * PAGINA)
    mapa[ANA:ANA + 4] = pack("<i", saldo(mapa, ANA) - 30)
    se_apaga()
    mapa[BEA:BEA + 4] = pack("<i", saldo(mapa, BEA) + 30)


def con_marcos(archivo):
    """Se copian las dos páginas, y se escriben cuando están bien."""
    marcos = bytearray(os.pread(archivo, 2 * PAGINA, 0))
    marcos[ANA:ANA + 4] = pack("<i", saldo(marcos, ANA) - 30)
    se_apaga()
    marcos[BEA:BEA + 4] = pack("<i", saldo(marcos, BEA) + 30)
    os.pwrite(archivo, marcos, 0)
# endregion


archivo = os.open("cuentas.db", os.O_RDWR | os.O_CREAT | os.O_TRUNC)
print("al volver, en el archivo hay")
for titulo, manera in ("con marcos", con_marcos), ("con mmap", con_el_mapa):
    os.pwrite(archivo, pack("<i4092xi4092x", 100, 100), 0)
    if os.fork() == 0:
        manera(archivo)
    os.wait()
    queda = os.pread(archivo, 2 * PAGINA, 0)
    ana, bea = saldo(queda, ANA), saldo(queda, BEA)
    print(f"{titulo:12} Ana {ana:3}, Bea {bea:3}, entre las dos {ana + bea}")
