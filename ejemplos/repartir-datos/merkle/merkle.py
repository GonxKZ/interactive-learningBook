"""Dos copias de cien mil datos que se quieren poner de acuerdo sin
mandárselo todo."""

from collections import Counter
from hashlib import md5
from random import Random


# region: arbol
def resumen(texto):
    return md5(texto.encode()).digest()


def cajon(clave, hojas):
    return clave * hojas // CLAVES


def arbol(datos, hojas):
    """Una lista por piso, de las hojas a la raíz."""
    cajones = [[] for _ in range(hojas)]
    for clave in sorted(datos):
        cajones[cajon(clave, hojas)].append(f"{clave}={datos[clave]}")
    pisos = [[resumen(" ".join(uno)) for uno in cajones]]
    while len(pisos[-1]) > 1:
        abajo = pisos[-1]
        pisos.append([md5(uno + otro).digest()
                      for uno, otro in zip(abajo[::2], abajo[1::2])])
    return pisos
# endregion


# region: compara
def distintas(uno, otro):
    """Baja desde la raíz solo por donde no coinciden."""
    mandados, mirar = 0, [0]
    for piso, suyo in zip(reversed(uno), reversed(otro)):
        mandados += len(mirar)
        difieren = [n for n in mirar if piso[n] != suyo[n]]
        mirar = [hijo for n in difieren for hijo in (2 * n, 2 * n + 1)]
    return mandados, difieren
# endregion


CLAVES, HOJAS = 100_000, 4096

if __name__ == "__main__":
    azar = Random(1987)
    copia = {clave: 1 for clave in range(CLAVES)}
    una = arbol(copia, HOJAS)
    caben = Counter(cajon(clave, HOJAS) for clave in copia)
    print("claves distintas   resúmenes   cajones   claves que se mandan")
    for cuantas in 0, 1, 10, 100, 1000, 10_000:
        otra = dict(copia)
        for clave in azar.sample(range(CLAVES), cuantas):
            otra[clave] = 2
        mandados, cajones = distintas(una, arbol(otra, HOJAS))
        claves = sum(caben[uno] for uno in cajones)
        print(f"{cuantas:12}{mandados:16}{len(cajones):10}{claves:15}")
