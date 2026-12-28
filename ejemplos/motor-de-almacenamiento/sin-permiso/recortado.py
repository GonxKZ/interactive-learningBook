"""La segunda página de un archivo ha dejado de poderse leer."""

import mmap
import os
import sys

PAGINA = 4096
archivo = os.open("tabla.db", os.O_RDWR | os.O_CREAT | os.O_TRUNC)
os.pwrite(archivo, bytes(2 * PAGINA), 0)

# region: lee
mapa = mmap.mmap(archivo, 2 * PAGINA, access=mmap.ACCESS_READ)
os.ftruncate(archivo, PAGINA)           # alguien lo recorta

if "mmap" in sys.argv:
    print("Lo que hay en la página 2:", mapa[PAGINA])
elif len(os.pread(archivo, PAGINA, PAGINA)) < PAGINA:
    print("La página 2 no se puede leer. Se avisa y se sigue.")
# endregion
