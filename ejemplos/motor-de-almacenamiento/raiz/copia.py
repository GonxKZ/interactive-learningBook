"""Un árbol en un archivo donde solo se escribe por el final. Lo único
que se escribe encima es la dirección de la raíz, que va al principio."""

import random
from collections import Counter
from itertools import chain, combinations


# region: archivo
class Archivo:
    def __init__(self):
        self.disco = {"raíz": None}     # sitio → lo que hay
        self.final = 1

    def nodo(self, *partes):
        """Un nodo nuevo, al final. Nunca se vuelve a tocar."""
        sitio, self.final = self.final, self.final + 1
        self.disco[sitio] = partes
        return sitio

    def mete(self, sitio, clave, valor):
        """Copia los nodos del camino, y apunta a los demás tal cual."""
        if sitio is None:
            return self.nodo(None, clave, valor, None)
        izquierda, suya, suyo, derecha = self.disco[sitio]
        if clave < suya:
            izquierda = self.mete(izquierda, clave, valor)
        elif clave > suya:
            derecha = self.mete(derecha, clave, valor)
        else:
            suyo = valor
        return self.nodo(izquierda, suya, suyo, derecha)
# endregion

    def cambia(self, clave, valor):
        self.disco["raíz"] = self.mete(self.disco["raíz"], clave, valor)


def lee(disco, sitio):
    """Todo lo que cuelga de un nodo."""
    if sitio is None:
        return []
    izquierda, clave, valor, derecha = disco[sitio]
    return [*lee(disco, izquierda), (clave, valor), *lee(disco, derecha)]


def trozos(cosas):
    return map(dict, chain.from_iterable(
        combinations(cosas, n) for n in range(len(cosas) + 1)))


archivo = Archivo()
for clave in 40, 20, 60, 10, 30, 50, 70:
    archivo.cambia(clave, 0)
antes = dict(archivo.disco)
archivo.cambia(30, 1)
cambios = {sitio: que for sitio, que in archivo.disco.items()
           if antes.get(sitio) != que}
raiz = {"raíz": cambios.pop("raíz")}
viejo, nuevo = (lee(disco, disco["raíz"]) for disco in (antes, archivo.disco))


# region: apagon
def apagon(con_fsync):
    """Lo que puede haber llegado al disco cuando se va la luz."""
    if con_fsync:       # la raíz se escribe cuando los nodos ya están
        yield from trozos(cambios.items())
        yield cambios | raiz
    else:
        yield from trozos((cambios | raiz).items())
# endregion


def como_esta(disco):
    try:
        hay = lee(disco, disco["raíz"])
    except KeyError:
        return "roto"
    return {str(viejo): "viejo", str(nuevo): "nuevo"}[str(hay)]


print(f"Un cambio escribe {len(cambios)} nodos y la raíz.")
print("al volver la luz, el árbol es   el viejo   el nuevo   no se lee")
for titulo, con in ("sin esperar a los nodos", False), ("con fsync", True):
    salen = Counter(como_esta(antes | llega) for llega in apagon(con))
    print(f"{titulo:31}{salen['viejo']:9}{salen['nuevo']:11}"
          f"{salen['roto']:12}")

azar = random.Random(2)
archivo = Archivo()
claves = azar.sample(range(1000), 1000)
for clave in claves:
    archivo.cambia(clave, 0)
for _ in range(9000):
    archivo.cambia(azar.randrange(1000), 1)
print(f"1000 claves y 10000 cambios dejan {len(archivo.disco) - 1} nodos,"
      f" y se usan {len(lee(archivo.disco, archivo.disco['raíz']))}.")
