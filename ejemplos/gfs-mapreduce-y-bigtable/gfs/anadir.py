"""Varios programas añaden al final del mismo archivo, sin avisarse."""

import random
import struct
import sys
import zlib

COPIAS = 3
RELLENO, SIN_ESCRIBIR = b"#", b"."


# region: anade
class Archivo:
    def __init__(self, trozo, falla, azar):
        self.trozo, self.falla, self.azar = trozo, falla, azar
        self.trozos = [self.vacio()]

    def vacio(self):
        return [bytearray() for _ in range(COPIAS)]

    def escribe(self, copia, sitio, datos):
        falta = sitio - len(copia)
        copia.extend(SIN_ESCRIBIR * falta)       # lo que se perdió antes
        copia[sitio:sitio + len(datos)] = datos

    def anade(self, registro):
        """Una vuelta. La copia 0 es la primaria y elige el sitio."""
        primaria, *otras = self.trozos[-1]
        sitio = len(primaria)
        if sitio + len(registro) > self.trozo:   # no cabe: al siguiente
            for copia in primaria, *otras:
                resto = self.trozo - len(copia)
                copia.extend(RELLENO * resto)
            self.trozos.append(self.vacio())
            return None
        self.escribe(primaria, sitio, registro)
        bien = True
        for copia in otras:
            if self.azar.random() < self.falla:
                bien = False                     # esta no se ha enterado
            else:
                self.escribe(copia, sitio, registro)
        return sitio if bien else None
# endregion


# region: lee
def envuelve(quien, numero, texto):
    """El largo, quién lo manda, su número, el texto y una suma."""
    cuerpo = struct.pack(">HBI", len(texto), quien, numero) + texto
    return cuerpo + struct.pack(">I", zlib.crc32(cuerpo))


def lee(copia):
    """Prueba en cada byte, y se queda con lo que cuadre con su suma."""
    sitio = 0
    while sitio + 11 <= len(copia):
        largo, quien, numero = struct.unpack_from(">HBI", copia, sitio)
        fin = sitio + 7 + largo
        if fin + 4 <= len(copia):
            suma, = struct.unpack_from(">I", copia, fin)
            if suma == zlib.crc32(copia[sitio:fin]):
                yield quien, numero
                sitio = fin + 4
                continue
        sitio += 1
# endregion


class Guion:
    """En lugar del azar: falla la escritura que se le diga."""
    def __init__(self, cual):
        self.queda = cual

    def random(self):
        self.queda -= 1
        return 0.0 if self.queda == 0 else 1.0


def tira():
    """Trozos de 32 letras y registros de 8, para verlos enteros."""
    archivo = Archivo(32, 0.5, Guion(3))     # la tercera: b1 en la copia 2
    for nombre in "a1", "b1", "c1", "a2", "b2":
        while archivo.anade((nombre * 4).encode()) is None:
            print(f"{nombre}: otra vez")
    for numero in range(COPIAS):
        print(f"copia {numero + 1}: ", end="")
        print("  |  ".join(
            " ".join(trozo[numero][n:n + 8].decode()
                     for n in range(0, len(trozo[numero]), 8))
            for trozo in archivo.trozos))


def muchos():
    azar = random.Random(2003)
    archivo = Archivo(4096, 0.02, azar)
    pendientes = [(quien, numero) for quien in range(4)
                  for numero in range(500)]
    azar.shuffle(pendientes)
    vueltas = 0
    for quien, numero in pendientes:
        texto = bytes(azar.choices(b"abcdefgh", k=azar.randint(20, 200)))
        registro, sitio = envuelve(quien, numero, texto), None
        while sitio is None:
            sitio, vueltas = archivo.anade(registro), vueltas + 1
    print(f"registros que se han mandado: {len(pendientes)}, en"
          f" {vueltas} vueltas y {len(archivo.trozos)} trozos")
    print(f"{'':10}{'leídos':>8}{'repetidos':>11}{'distintos':>11}"
          f"{'relleno':>10}{'huecos':>8}")
    for numero in range(COPIAS):
        leidos = [suyo for trozo in archivo.trozos
                  for suyo in lee(trozo[numero])]
        todo = b"".join(trozo[numero] for trozo in archivo.trozos)
        print(f"{'copia ' + str(numero + 1):10}{len(leidos):8}"
              f"{len(leidos) - len(set(leidos)):11}{len(set(leidos)):11}"
              f"{100 * todo.count(RELLENO) / len(todo):8.1f} %"
              f"{100 * todo.count(SIN_ESCRIBIR) / len(todo):6.1f} %")


def por_su_cuenta():
    """Cada uno pregunta cuánto mide y escribe ahí, como en un disco."""
    azar = random.Random(2003)
    copia = bytearray()
    quedan = [[(quien, numero) for numero in range(500)]
              for quien in range(4)]
    sabe = [None] * 4                            # lo que cree que mide
    while any(quedan):
        quien = azar.choice([q for q in range(4) if quedan[q]])
        if sabe[quien] is None:
            sabe[quien] = len(copia)
            continue
        texto = bytes(azar.choices(b"abcdefgh", k=azar.randint(20, 200)))
        registro = envuelve(*quedan[quien].pop(0), texto)
        sitio, sabe[quien] = sabe[quien], None
        copia[sitio:sitio + len(registro)] = registro
    print(f"preguntando cuánto mide y escribiendo ahí: de 2000 se leen"
          f" {len(set(lee(copia)))}")


{"tira": tira, "muchos": muchos, "cuenta": por_su_cuenta}[sys.argv[1]]()
