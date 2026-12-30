import gc

from _testinternalcapi import hamt
from palabras import Palabra, con

arbol = con("cama", "mesa", "silla", "lámpara", "taza")
for texto in ("silla", "taza", "pantalla", "alfombra"):
    Palabra.comparadas = 0
    vale = arbol.get(Palabra(texto))
    print(f"{texto}: {vale}, claves comparadas: {Palabra.comparadas}")


def raiz(arbol):
    return next(nombre for uno in gc.get_referents(arbol) if (nombre := type(uno).__name__) != "type")


numeros = hamt()
for n in range(17):
    numeros = numeros.set(n, n)
    if n >= 15:
        print(f"con {n + 1} ramas: {raiz(numeros)}")
for n in (16, 15):
    numeros = numeros.delete(n)
    print(f"se quita una, y con {n}: {raiz(numeros)}")
