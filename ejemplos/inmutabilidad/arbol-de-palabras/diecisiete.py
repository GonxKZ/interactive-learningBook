import sys
from collections import Counter

from _testinternalcapi import hamt
from palabras import nodos


def dice(que, arbol, antes=hamt()):
    ya = {id(nodo) for nodo in nodos(antes)}
    nuevos = Counter(type(nodo).__name__ for nodo in nodos(arbol) if id(nodo) not in ya)
    raiz = next(nodos(arbol))
    print(f"{que}: la raíz es {type(raiz).__name__} de {sys.getsizeof(raiz)} bytes")
    print(f"    nodos nuevos: {dict(nuevos)}")


# Las claves son números, que tienen por hash a ellos mismos.
arbol = hamt()
for n in range(16):
    arbol = arbol.set(n, n)
con_una_mas = arbol.set(16, 16)
dice("con 16 ramas", arbol)
dice("con 17 ramas", con_una_mas, arbol)
de_dieciseis = con_una_mas.delete(16)
dice("se quita una, y con 16", de_dieciseis, con_una_mas)
print("los dos árboles de 16 son iguales:", de_dieciseis == arbol)
dice("se quita otra, y con 15", de_dieciseis.delete(15), de_dieciseis)
