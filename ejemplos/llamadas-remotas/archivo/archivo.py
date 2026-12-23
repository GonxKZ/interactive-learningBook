"""Copiar archivos por una red en la que cada tramo se comprueba."""

from hashlib import sha256
from random import Random
from zlib import crc32

azar = Random(6)
PAQUETE = 1000
CADA = 1_000_000  # bytes que pasan, más o menos, entre dos fallos


# region: pasarela
def pasarela(paquete, averiada=False):
    """Recibe un paquete, comprueba su suma y lo manda con otra nueva."""
    datos, suma = paquete
    if crc32(datos) != suma:
        raise OSError("paquete estropeado por el cable")
    salida = bytearray(datos)  # aquí dentro no lo vigila nadie
    if averiada and azar.random() < PAQUETE / CADA:
        i = azar.randrange(len(salida) - 1)
        salida[i], salida[i + 1] = salida[i + 1], salida[i]
    return bytes(salida), crc32(salida)
# endregion


# region: copia
def copia(archivo):
    """Pasa un archivo por tres pasarelas. La de en medio está averiada."""
    trozos = []
    for i in range(0, len(archivo), PAQUETE):
        paquete = archivo[i:i + PAQUETE], crc32(archivo[i:i + PAQUETE])
        for averiada in False, True, False:
            paquete = pasarela(paquete, averiada)
        trozos.append(paquete[0])
    return b"".join(trozos)


def copia_con_cuidado(archivo):
    """La misma, y al final se comparan los dos extremos."""
    for intento in range(1, 10):
        copiado = copia(archivo)
        if sha256(copiado).digest() == sha256(archivo).digest():
            return copiado, intento
    raise OSError("esto no va")
# endregion


archivos = [azar.randbytes(300_000) for _ in range(40)]
copiados = [copia(a) for a in archivos]
malos = sum(a != c for a, c in zip(archivos, copiados))
print(f"comprobando cada tramo: 40 archivos copiados, {malos} estropeados,"
      " ningún aviso")
con_cuidado = [copia_con_cuidado(a) for a in archivos]
malos = sum(a != c for a, (c, _) in zip(archivos, con_cuidado))
veces = sum(n for _, n in con_cuidado)
print(f"comprobando los extremos: {malos} estropeados,"
      f" con {veces} copias en vez de 40")
