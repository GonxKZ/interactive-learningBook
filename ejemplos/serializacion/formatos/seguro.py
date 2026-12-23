"""Un lector de FlatBuffers al que le llegan bytes estropeados."""

from collections import Counter

import flat
from particula import UNA, Particula
from vista import Vista


# region: segura
class Fuera(Exception):
    pass


class VistaSegura(Vista):
    def lee(self, formato, sitio):
        cuanto = {"B": 1, "H": 2, "I": 4, "i": 4, "f": 4}[formato[-1]]
        if not 0 <= sitio <= len(self.bytes) - cuanto:
            raise Fuera(f"quería leer en el {sitio}")
        return super().lee(formato, sitio)
# endregion


FORMATOS = "<I", "<f", "<f", "<f", "<f", "<I", "<I"


def particula(vista):
    tabla = flat.sigue(vista, 0)
    return Particula(*(flat.lee_campo(vista, tabla, i, formato, 0)
                       for i, formato in enumerate(FORMATOS)))


# region: prueba
def prueba(clase):
    """Cambia un byte, de todas las maneras posibles, y lee la partícula."""
    bueno, cuenta = flat.particula(UNA), Counter()
    for i in range(len(bueno)):
        for byte in range(256):
            if byte != bueno[i]:
                malo = bueno[:i] + bytes([byte]) + bueno[i + 1:]
                cuenta[que_pasa(clase(malo))] += 1
    return cuenta
# endregion


def que_pasa(vista):
    try:
        leida = particula(vista)
    except Fuera:
        return "se niega a leer"
    except Exception as error:
        return f"revienta con {type(error).__name__}"
    return "lee lo mismo" if leida == UNA else "lee otra cosa"


for clase in Vista, VistaSegura:
    print(clase.__name__)
    for que, cuantas in sorted(prueba(clase).items()):
        print(f"  {que:28} {cuantas:6}")
