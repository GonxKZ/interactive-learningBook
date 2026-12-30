import copy
import sys

# region: parcial
def resto(x):
    return 1 + 2 * x

print("vuelve, y se le suma 10:", 10 + resto(5))
# endregion

# region: un-solo-uso
def cuenta():
    yield 1
    yield 2

parado = cuenta()
next(parado)
try:
    copy.copy(parado)
except TypeError as error:
    print("no se deja copiar:", error)
# endregion

# region: completa
def resto_entero(x):
    print("escribe", 1 + 2 * x, "y termina el programa")
    sys.exit()

print("aquí no se llega", 10 + resto_entero(5))
# endregion
