"""Traer unos recursos por seis conexiones de HTTP/1.1 o por una de HTTP/2.

Un modelo por vueltas: en cada una, cada conexión manda lo que le deja su ventana.
Lo que se pierde se repite en la vuelta siguiente. Todo lo demás es ideal.
"""

import random
import sys
from statistics import median

# 88 recursos de 11 segmentos son los de una página corriente de 2013, de 15 KB cada uno.
RECURSOS, SEGMENTOS = map(int, sys.argv[1:])
VECES = 201


class Conexion:
    def __init__(self):
        self.ventana, self.creciendo_deprisa = 10, True

    def vuelta(self, quieren, perdida, azar):
        """Cuántos segmentos llegan de los que quiere mandar."""
        salen = min(quieren, self.ventana)
        pierde = sum(azar.random() < perdida for _ in range(salen))
        if pierde:
            self.ventana = max(2, self.ventana // 2)
            self.creciendo_deprisa = False
        elif salen == self.ventana:
            self.ventana += self.ventana if self.creciendo_deprisa else 1
        return salen - pierde


def con_http2(perdida, azar):
    """Todos los recursos están pedidos desde el principio."""
    conexion, faltan, vueltas = Conexion(), RECURSOS * SEGMENTOS, 0
    while faltan:
        faltan -= conexion.vuelta(faltan, perdida, azar)
        vueltas += 1
    return vueltas


def con_http1(perdida, azar, cuantas=6):
    """Cada conexión pide el recurso siguiente cuando acaba con el que tiene."""
    conexiones = [[Conexion(), 0] for _ in range(cuantas)]
    por_pedir, vueltas = RECURSOS, 0
    while por_pedir or any(faltan for _, faltan in conexiones):
        for suya in conexiones:
            if suya[1] == 0 and por_pedir:
                suya[1], por_pedir = SEGMENTOS, por_pedir - 1
            suya[1] -= suya[0].vuelta(suya[1], perdida, azar)
        vueltas += 1
    return vueltas


def mediana(como, perdida):
    return median(como(perdida, random.Random(semilla)) for semilla in range(VECES))


print("se pierde   seis de HTTP/1.1   una de HTTP/2")
for perdida in (0, 0.0001, 0.001, 0.002, 0.005, 0.01, 0.02):
    seis, una = mediana(con_http1, perdida), mediana(con_http2, perdida)
    print(f"{100 * perdida:6.2f} %   {seis:9} vueltas   {una:7} vueltas".replace(".", ",", 1))
