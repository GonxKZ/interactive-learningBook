"""Las mismas dos capas, puestas en los dos órdenes."""
import hashlib
import itertools
import zlib


class Disco:
    def __init__(self):
        self.bytes = b""

    def pon(self, datos):
        self.bytes += datos

    def cierra(self):
        pass


def clave():
    """Bytes que parecen al azar y que salen siempre iguales."""
    for n in itertools.count():
        yield from hashlib.sha256(b"la clave %d" % n).digest()


# region: capas
class Comprime:
    def __init__(self, siguiente):
        self.siguiente, self.compresor = siguiente, zlib.compressobj()

    def pon(self, datos):
        self.siguiente.pon(self.compresor.compress(datos))

    def cierra(self):
        self.siguiente.pon(self.compresor.flush())
        self.siguiente.cierra()


class Cifra:
    def __init__(self, siguiente):
        self.siguiente, self.clave = siguiente, clave()

    def pon(self, datos):
        self.siguiente.pon(bytes(a ^ b for a, b in zip(datos, self.clave)))

    def cierra(self):
        self.siguiente.cierra()
# endregion


def guarda(salida, mapa):
    for i in range(0, len(mapa), 1000):
        salida.pon(mapa[i:i + 1000])
    salida.cierra()


def descifra(datos):
    return bytes(a ^ b for a, b in zip(datos, clave()))


# Mil filas de mil casillas, casi todo hierba.
mapa = b"".join(
    bytes(2 if abs(x - 400 - y // 9) < 6 else (x * y) % 97 == 0
          for x in range(1000))
    for y in range(1000)
)
print(f"el mapa sin tocar        {len(mapa) / 1000:7.0f} KB")
disco = Disco()
guarda(Comprime(Cifra(disco)), mapa)
assert zlib.decompress(descifra(disco.bytes)) == mapa
print(f"se comprime y se cifra   {len(disco.bytes) / 1000:7.0f} KB")
disco = Disco()
guarda(Cifra(Comprime(disco)), mapa)
assert descifra(zlib.decompress(disco.bytes)) == mapa
print(f"se cifra y se comprime   {len(disco.bytes) / 1000:7.0f} KB")
