import dis
import sys


# region: suena
def suena(cancion):
    return cancion.minutos
# endregion


# region: cuantas
class Cancion:
    minutos = 4


def cuantas():
    una = Cancion()
    print("una variable:", sys.getrefcount(una))
    lista = [una, una]
    print("y dos sitios de una lista:", sys.getrefcount(una))
# endregion


cuantas()
dis.dis(suena)
