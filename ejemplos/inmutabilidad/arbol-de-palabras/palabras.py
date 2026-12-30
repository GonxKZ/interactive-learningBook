import gc
import sys
from zlib import crc32

from _testinternalcapi import hamt


class Palabra:
    """Una clave que usa `crc32` como hash y cuenta cuántas veces la comparan."""

    comparadas = 0

    def __init__(self, texto):
        self.texto = texto

    def __hash__(self):
        return crc32(self.texto.encode())

    def __eq__(self, otra):
        Palabra.comparadas += 1
        return self.texto == otra.texto


def nodos(objeto):
    """Los nodos que cuelgan de un árbol, de arriba abajo."""
    for otro in gc.get_referents(objeto):
        if type(otro).__name__.startswith("hamt_"):
            yield otro
            yield from nodos(otro)


def huecos(nodo):
    """Lo que hay en cada hueco, empezando por la rama más alta."""
    for otro in gc.get_referents(nodo):
        if isinstance(otro, Palabra):
            yield otro.texto
        elif type(otro).__name__.startswith("hamt_"):
            yield "otro nodo"


def con(*textos, desde=hamt(), clave=Palabra):
    arbol = desde
    for texto in textos:
        arbol = arbol.set(clave(texto), len(texto))
    return arbol


def cuenta(que, arbol, antes=hamt()):
    ya = {id(nodo) for nodo in nodos(antes)}
    print(f"{que}, nodos nuevos: {sum(id(nodo) not in ya for nodo in nodos(arbol))}")
    for nodo in nodos(arbol):
        print(f"    {type(nodo).__name__} de {sys.getsizeof(nodo)} bytes: {', '.join(huecos(nodo))}")


if __name__ == "__main__":
    # region: cambios
    cuatro = con("cama", "mesa", "silla", "lámpara")
    cinco = con("taza", desde=cuatro)
    cuenta("un árbol vacío", hamt())
    cuenta("cuatro palabras", cuatro)
    cuenta("se pone taza", cinco, cuatro)
    cuenta("se pone plato", con("plato", desde=cuatro), cuatro)
    cuenta("silla pasa a valer 6", cuatro.set(Palabra("silla"), 6), cuatro)
    cuenta("se quita taza", cinco.delete(Palabra("taza")), cinco)
    cuenta("se pone mancha", con("mancha", desde=cinco), cinco)
    cuenta("dos con el mismo hash", con("descosido", "limosnador"))
    print("poner taza otra vez con un 4 devuelve el mismo árbol:", con("taza", desde=cinco) is cinco)
    con_lista = hamt().set(Palabra("taza"), [4])
    print("y con otra lista igual:", con_lista.set(Palabra("taza"), [4]) is con_lista)
    cuatro.set(Palabra("taza"), 4)
    print("sin guardar lo que devuelve, las palabras siguen siendo", len(cuatro))
    # endregion
