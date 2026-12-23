"""Las claves de una tabla de páginas, tal como quedan ordenadas."""

import struct
import sys

PAGINAS = ["maps.google.com/index.html", "www.cnn.com/", "google.com/",
           "mail.google.com/", "cnn.com/deportes", "zoo.org/"]


# region: clave
def del_reves(url):
    """com.google.maps/index.html en lugar de maps.google.com/..."""
    maquina, barra, camino = url.partition("/")
    return ".".join(reversed(maquina.split("."))) + barra + camino


def en_bytes(fila, columna, cuando):
    """Al comparar los bytes, la más reciente queda la primera."""
    return (fila.encode() + b"\0" + columna.encode() + b"\0"
            + struct.pack(">Q", 2**64 - 1 - cuando))


def de_bytes(clave):
    fila, columna, resto = clave.split(b"\0", 2)
    cuando = 2**64 - 1 - struct.unpack(">Q", resto)[0]
    return fila.decode(), columna.decode(), cuando
# endregion


def filas():
    print("por la dirección".ljust(32) + "con la máquina del revés")
    for una, otra in zip(sorted(PAGINAS), sorted(map(del_reves, PAGINAS))):
        print(f"{una:32}{otra}")


def celdas():
    tabla = [("com.cnn.www", "contents:", 3),
             ("com.cnn.www", "contents:", 6),
             ("com.cnn.www", "anchor:my.look.ca", 8),
             ("com.cnn.www", "contents:", 5),
             ("com.cnn.www", "anchor:cnnsi.com", 9),
             ("com.cnn", "language:", 4)]
    for clave in sorted(en_bytes(*celda) for celda in tabla):
        fila, columna, cuando = de_bytes(clave)
        final = clave[-9:].hex(" ")
        print(f"{fila:12} {columna:18} t{cuando}   ...{final}")


{"filas": filas, "celdas": celdas}[sys.argv[1]]()
