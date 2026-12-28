"""Las sumas de comprobación de un trozo, de 64 KB en 64 KB."""

import zlib

BLOQUE = 64 * 1024


class Mal(Exception):
    pass


# region: copia
class Copia:
    def __init__(self, datos):
        self.disco = bytearray(datos)
        self.sumas = [zlib.crc32(datos[n:n + BLOQUE])
                      for n in range(0, len(datos), BLOQUE)]
        self.leidos = 0

    def bloque(self, cual):
        datos = self.disco[cual * BLOQUE:(cual + 1) * BLOQUE]
        self.leidos += len(datos)
        if zlib.crc32(datos) != self.sumas[cual]:
            raise Mal(f"el bloque {cual} no cuadra con su suma")
        return datos

    def lee(self, sitio, cuantos):
        """Comprueba todos los bloques que toca antes de dar nada."""
        fin = sitio + cuantos
        bloques = range(sitio // BLOQUE, (fin - 1) // BLOQUE + 1)
        datos = b"".join(self.bloque(cual) for cual in bloques)
        return datos[sitio % BLOQUE:][:cuantos]

    def anade(self, datos):
        """Dentro del último bloque. Sigue la suma donde estaba."""
        self.disco += datos
        self.sumas[-1] = zlib.crc32(datos, self.sumas[-1])

    def escribe_encima(self, sitio, datos, comprueba):
        cual = sitio // BLOQUE
        if comprueba:
            self.bloque(cual)
        self.disco[sitio:sitio + len(datos)] = datos
        self.sumas[cual] = zlib.crc32(
            self.disco[cual * BLOQUE:(cual + 1) * BLOQUE])
# endregion


def prueba(nombre, haz):
    try:
        print(f"{nombre}: {haz()}")
    except Mal as error:
        print(f"{nombre}: {error}")


def nueva():
    copia = Copia(bytes(range(256)) * 640)       # dos bloques y medio
    copia.disco[150_000] ^= 1                    # se estropea un bit
    return copia


copia = nueva()
prueba("leer 10 bytes del primer bloque",
       lambda: copia.lee(100, 10).hex(" "))
print("  leídos del disco:", copia.leidos)
prueba("leer el del bit cambiado", lambda: copia.lee(149_998, 4).hex(" "))

copia = nueva()
copia.anade(b"y sigue")
prueba("añadir detrás sin mirar, y leer", lambda: copia.lee(150_000, 4))

copia = nueva()
copia.escribe_encima(140_000, b"encima", comprueba=False)
prueba("escribir encima sin mirar, y leer",
       lambda: copia.lee(149_998, 4).hex(" "))
copia = nueva()
prueba("escribir encima mirando antes",
       lambda: copia.escribe_encima(140_000, b"encima", comprueba=True))
