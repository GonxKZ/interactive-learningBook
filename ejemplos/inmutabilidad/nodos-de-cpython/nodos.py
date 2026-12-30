import gc
import sys
from collections import Counter

from _testinternalcapi import hamt


class Clave:
    """Una clave a la que se le puede elegir el hash."""

    def __init__(self, nombre, su_hash):
        self.nombre, self.su_hash = nombre, su_hash

    def __hash__(self):
        return self.su_hash

    def __eq__(self, otra):
        return self.nombre == otra.nombre


def nodos(objeto):
    for otro in gc.get_referents(objeto):
        if type(otro).__name__.startswith("hamt"):
            yield f"{type(otro).__name__} de {sys.getsizeof(otro)}"
            yield from nodos(otro)


def con(*hashes):
    mapa = hamt()
    for nombre, su_hash in enumerate(hashes):
        mapa = mapa.set(Clave(nombre, su_hash), "valor")
    return Counter(nodos(mapa))


for que, hashes in {
    "16 ramas": range(16),
    "17 ramas": range(17),
    "3 claves con el mismo hash": (7, 7, 7),
}.items():
    print(que)
    for nodo, cuantos in con(*hashes).items():
        print("   ", cuantos, nodo)
