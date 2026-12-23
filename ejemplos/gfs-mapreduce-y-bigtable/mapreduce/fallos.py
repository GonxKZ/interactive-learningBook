"""Se apaga una máquina, y sus tareas map se repiten en otra."""

import random

from mapreduce import junta, palabras, suma, tarea_map

R = 2
TEXTOS = [(f"doc{n}", "luna sol mar luna sol luna") for n in range(8)]


def una_de_cada_dos(azar):
    """Para ir más deprisa, cuenta solo la mitad de los documentos."""
    def funcion(clave, texto):
        if azar.random() < 0.5:
            yield from palabras(clave, texto)
    return funcion


# region: apagon
def con_apagon(funcion):
    """El reduce 0 lee lo que hizo la primera map. Entonces se apaga su
    máquina, la map se repite, y el reduce 1 lee lo de la segunda."""
    primera = tarea_map(funcion, TEXTOS, R)
    segunda = tarea_map(funcion, TEXTOS, R)
    return dict(junta(suma, primera[0])) | dict(junta(suma, segunda[1]))
# endregion


print("en cada documento, luna sale 3 veces, sol 2 y mar 1")
print("contando todos:      ", con_apagon(palabras))
for semilla in 1, 2, 4:
    print("contando uno de dos: ",
          con_apagon(una_de_cada_dos(random.Random(semilla))))
