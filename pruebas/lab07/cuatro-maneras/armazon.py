# Lo que rodea a los programas de Python. El generador añade los programas y la lista PROGRAMAS al final.
import gc
import sys
import weakref

gc.disable()
salida = []


class Nodo:
    def __init__(self, nombre):
        self.nombre = nombre
        self.izq = None
        self.der = None
        quedan.add(nombre)

    def __del__(self):
        salida.append("~" + self.nombre)
        quedan.discard(self.nombre)


quedan = set()


def usar(nodo):
    if isinstance(nodo, weakref.ref):
        nodo = nodo()
    if nodo is not None:
        salida.append("=" + nodo.nombre)


def paso():
    salida.append("|")


def ejecutar(programa):
    quedan.clear()
    salida.append("\n@")
    try:
        programa()
    except (AttributeError, TypeError):
        salida.append("\n!n")
    else:
        paso()
        salida.append("\n$" + "".join(" " + nombre for nombre in sorted(quedan)))
    antes = len(salida)
    gc.collect()
    del salida[antes:]


