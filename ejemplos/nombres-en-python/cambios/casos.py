"""Lo que hace cada recorrido de Python de `lam-tres-modelos-de-variable`."""

import copy


class Particula:
    def __init__(self):
        self.x, self.v = 0, 3

    def __del__(self):
        print("  se va una partícula")


def otra():
    p = Particula()
    q = p
    q = Particula()
    q.x = 9
    print("con otra Particula():", p.x, q.x)


def copiada():
    # region copia
    p = Particula()
    q = copy.copy(p)
    print("la misma partícula:", q is p, "· el mismo 3:", q.v is p.v)
    q.x = 9
    print("p.x =", p.x, "· q.x =", q.x)
    # endregion


def sin_nombres():
    p = Particula()
    q = p
    del p
    print("sin p, q.x sigue valiendo", q.x)
    del q
    print("sin q")


def un_texto():
    n = 5
    m = n
    m = "seis"
    print("n es", type(n).__name__, "y m es", type(m).__name__)


for caso in (otra, copiada, sin_nombres, un_texto):
    print(caso.__name__)
    caso()
