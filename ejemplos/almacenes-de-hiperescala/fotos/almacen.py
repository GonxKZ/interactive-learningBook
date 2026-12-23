"""Un almacén de fotos en un solo archivo, a la manera de Haystack."""

import os
import struct
import sys
import tempfile
import zlib

# region: aguja
# Una marca, la cookie, la foto, cuál, si está borrada y cuánto ocupa.
CABECERA = struct.Struct("<4sQQIBI")
PIE = struct.Struct("<4sI")           # marca y suma de comprobación
EMPIEZA, ACABA = b"AGUJ", b"AJUG"


def aguja(foto, cual, cookie, datos):
    bytes_ = CABECERA.pack(EMPIEZA, cookie, foto, cual, 0, len(datos))
    bytes_ += datos + PIE.pack(ACABA, zlib.crc32(datos))
    return bytes_ + bytes(-len(bytes_) % 8)   # hasta un múltiplo de 8
# endregion


BORRADA = 24                 # dónde cae la bandera, desde el principio


# region: volumen
class Volumen:
    def __init__(self, camino):
        self.camino, self.lecturas = camino, 0
        self.disco = os.open(camino, os.O_RDWR | os.O_CREAT)
        self.indice = {}      # (foto, cuál) -> (dónde empieza, cuánto)

    def guarda(self, foto, cual, cookie, datos):
        entera = aguja(foto, cual, cookie, datos)
        donde = os.lseek(self.disco, 0, os.SEEK_END)
        os.write(self.disco, entera)
        self.indice[foto, cual] = donde, len(entera)

    def lee(self, foto, cual, cookie):
        if (foto, cual) not in self.indice:
            return "no está"
        donde, cuanto = self.indice[foto, cual]
        entera = os.pread(self.disco, cuanto, donde)     # y ya está
        self.lecturas += 1
        _, suya, _, _, borrada, largo = CABECERA.unpack_from(entera)
        datos = entera[CABECERA.size:CABECERA.size + largo]
        _, suma = PIE.unpack_from(entera, CABECERA.size + largo)
        if borrada:
            del self.indice[foto, cual]
            return "borrada"
        if suya != cookie:
            return "la cookie no es la suya"
        return datos if zlib.crc32(datos) == suma else "estropeada"

    def borra(self, foto, cual):
        donde, _ = self.indice.pop((foto, cual))
        os.pwrite(self.disco, b"\1", donde + BORRADA)
# endregion

    # region: compacta
    def compacta(self, camino):
        """Copia a otro archivo lo que sigue vivo."""
        nuevo = Volumen(camino)
        for clave, (donde, cuanto) in self.indice.items():
            entera = os.pread(self.disco, cuanto, donde)
            hasta_aqui = os.lseek(nuevo.disco, 0, os.SEEK_CUR)
            os.write(nuevo.disco, entera)
            nuevo.indice[clave] = hasta_aqui, cuanto
        return nuevo
    # endregion

    # region: repasa
    def repasa(self):
        """Apunta lo que haya detrás de lo último que estaba apuntado."""
        donde, cuanto = max(self.indice.values())
        donde, nuevas = donde + cuanto, 0
        while donde < self.ocupa():
            cabeza = os.pread(self.disco, CABECERA.size, donde)
            _, _, foto, cual, _, largo = CABECERA.unpack(cabeza)
            cuanto = CABECERA.size + largo + PIE.size
            cuanto += -cuanto % 8
            self.indice[foto, cual] = donde, cuanto
            donde, nuevas = donde + cuanto, nuevas + 1
        return nuevas
    # endregion

    def ocupa(self):
        return os.fstat(self.disco).st_size


def cookie_de(foto):
    return zlib.crc32(b"al azar" + bytes(foto)) << 20 | foto


def lleno(donde):
    volumen = Volumen(os.path.join(donde, "volumen"))
    for foto in range(1000):
        for cual, tamaño in enumerate((60_000, 25_000, 9_000, 3_000)):
            volumen.guarda(foto, cual, cookie_de(foto),
                           bytes([foto % 256]) * tamaño)
    return volumen


def una():
    entera = aguja(7, 2, 0x5EED_CAFE, b"un gato")
    campos = [("marca", 4), ("cookie", 8), ("foto", 8), ("cual", 4),
              ("borrada", 1), ("tamaño", 4), ("datos", 7), ("marca", 4),
              ("suma", 4), ("relleno", 4)]
    desde = 0
    for nombre, cuantos in campos:
        print(f"{desde:3}  {nombre:9}"
              f"{entera[desde:desde + cuantos].hex(' ')}")
        desde += cuantos
    assert desde == len(entera)
    print(f"{len(entera)} bytes, y {len(entera) - 7} no son de la foto")


def lecturas():
    with tempfile.TemporaryDirectory() as donde:
        volumen = lleno(donde)
        print(f"{len(volumen.indice)} fotos en un archivo de"
              f" {volumen.ocupa() / 1e6:.1f} MB")
        for foto in range(0, 1000, 10):
            datos = volumen.lee(foto, 2, cookie_de(foto))
            assert datos == bytes([foto % 256]) * 9000
        print(f"100 fotos pedidas, {volumen.lecturas} lecturas")
        print("probando con otra cookie:", volumen.lee(7, 2, 1234))


def compactar():
    with tempfile.TemporaryDirectory() as donde:
        volumen = lleno(donde)
        antes = volumen.ocupa()
        for foto in range(0, 1000, 4):
            for cual in range(4):
                volumen.borra(foto, cual)
        print(f"antes de borrar          {antes / 1e6:6.1f} MB")
        print(f"borrada una de cada cuatro{volumen.ocupa() / 1e6:5.1f} MB")
        nuevo = volumen.compacta(os.path.join(donde, "otro"))
        print(f"después de compactar     {nuevo.ocupa() / 1e6:6.1f} MB")
        assert nuevo.lee(5, 1, cookie_de(5)) == bytes([5]) * 25_000


# region: arranca
def arrancar():
    """El índice se guarda de vez en cuando. Aquí se ha guardado antes
    de borrar la foto 8 y de subir la 1000."""
    with tempfile.TemporaryDirectory() as donde:
        volumen = lleno(donde)
        guardado = dict(volumen.indice)
        volumen.borra(8, 0)
        volumen.guarda(1000, 0, cookie_de(1000), b"la nueva")

        otra_vez = Volumen(volumen.camino)       # se ha ido la luz
        otra_vez.indice = guardado
        print("la 8, recién borrada:", otra_vez.lee(8, 0, cookie_de(8)))
        print("la 1000, recién subida:",
              otra_vez.lee(1000, 0, cookie_de(1000)))
        sin_apuntar = otra_vez.repasa()
        print(f"repasando el final salen {sin_apuntar} sin apuntar")
        print("la 1000, ahora:",
              otra_vez.lee(1000, 0, cookie_de(1000)).decode())
# endregion


{"una": una, "lecturas": lecturas, "compactar": compactar,
 "arrancar": arrancar}[sys.argv[1]]()
