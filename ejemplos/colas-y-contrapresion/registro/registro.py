"""Una partición como las de Kafka en 2011. Los mensajes se guardan detrás del último."""

import struct
import zlib
from bisect import bisect_right
from pathlib import Path

CABE = 200  # bytes por segmento. En Kafka, del orden de un gigabyte


class Particion:
    def __init__(self, carpeta):
        self.carpeta = Path(carpeta)
        self.carpeta.mkdir(exist_ok=True)
        # region: empieza
        self.primeros = sorted(int(archivo.stem) for archivo in self.carpeta.glob("*.log"))
        if not self.primeros:
            self.abre(0)
        # endregion

    def archivo(self, primero):
        return self.carpeta / f"{primero:020}.log"

    def abre(self, primero):
        self.primeros.append(primero)
        self.archivo(primero).touch()

    # region: apunta
    def apunta(self, letras):
        """Lo pone al final y dice en qué sitio ha quedado."""
        ultimo = self.primeros[-1]
        sitio = ultimo + self.archivo(ultimo).stat().st_size
        if sitio - ultimo >= CABE:
            self.abre(sitio)
            ultimo = sitio
        with self.archivo(ultimo).open("ab") as archivo:
            archivo.write(struct.pack("<II", len(letras), zlib.crc32(letras)) + letras)
        return sitio
    # endregion

    # region: lee
    def lee(self, sitio, como_mucho=100):
        """Los mensajes que empiezan en «sitio», y dónde empieza el siguiente."""
        if sitio < self.primeros[0]:
            raise LookupError(f"el {sitio} ya no está, y lo más viejo es el {self.primeros[0]}")
        primero = self.primeros[bisect_right(self.primeros, sitio) - 1]
        with self.archivo(primero).open("rb") as archivo:
            archivo.seek(sitio - primero)
            trozo = archivo.read(como_mucho)
        mensajes, i = [], 0
        while i + 8 <= len(trozo):
            largo, suma = struct.unpack_from("<II", trozo, i)
            letras = trozo[i + 8 : i + 8 + largo]
            if len(letras) < largo:
                break  # se ha quedado a medias, y vendrá en la próxima
            assert zlib.crc32(letras) == suma
            mensajes.append((sitio + i, letras.decode()))
            i += 8 + largo
        return mensajes, sitio + i
    # endregion

    # region: caduca
    def caduca(self, cuantos):
        """Borra los segmentos más viejos, sin mirar quién los ha leído."""
        for primero in self.primeros[:cuantos]:
            self.archivo(primero).unlink()
        del self.primeros[:cuantos]
    # endregion


def llena(carpeta, cuantos=20):
    particion = Particion(carpeta)
    sitios = [particion.apunta(f"venta {i}: {i * 37 % 90} €".encode()) for i in range(cuantos)]
    return particion, sitios
