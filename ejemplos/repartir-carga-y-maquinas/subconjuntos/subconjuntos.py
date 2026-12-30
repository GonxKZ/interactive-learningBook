"""Trescientos clientes, trescientos servidores y unos pocos para cada uno."""

import random
import sys
from collections import Counter


# region: azar
def al_azar(servidores, cliente, cuantos):
    lista = list(servidores)
    random.Random(f"cliente {cliente}").shuffle(lista)
    return lista[:cuantos]
# endregion


# region: rondas
def por_rondas(servidores, cliente, cuantos):
    """El del libro de Google. Los de una ronda barajan igual."""
    grupos = len(servidores) // cuantos
    ronda, suyo = divmod(cliente, grupos)
    lista = list(servidores)
    random.Random(ronda).shuffle(lista)
    return lista[suyo * cuantos:(suyo + 1) * cuantos]
# endregion


def sin_barajar(servidores, cliente, cuantos):
    """Igual, pero todas las rondas con la lista en orden."""
    suyo = cliente % (len(servidores) // cuantos)
    return list(servidores)[suyo * cuantos:(suyo + 1) * cuantos]


def reparto():
    print("clientes que le tocan a cada servidor, con 300 y 300")
    print(f"{'':26}{'media':>6}{'el que menos':>14}{'el que más':>12}")
    for cuantos in 10, 30, 90, 225:
        for nombre, manera in ("al azar", al_azar), ("por rondas",
                                                     por_rondas):
            if manera is por_rondas and 300 % cuantos:
                continue
            tocan = Counter({s: 0 for s in range(300)})
            for cliente in range(300):
                tocan.update(manera(range(300), cliente, cuantos))
            menos, mas = min(tocan.values()), max(tocan.values())
            print(f"{cuantos:4} cada uno, {nombre:11}{cuantos:6}"
                  f"{menos:8} {100 * menos / cuantos:3.0f} %"
                  f"{mas:6} {100 * mas / cuantos:3.0f} %")


# region: caen
def caen(manera, apagados, cuantos=10):
    """Lo que recibe el que más, si los clientes de los apagados se lo
    reparten entre los que les quedan. Lo normal es 1."""
    recibe = Counter()
    for cliente in range(300):
        quedan = [s for s in manera(range(300), cliente, cuantos)
                  if s not in apagados]
        for servidor in quedan:
            recibe[servidor] += 1 / len(quedan)
    return max(recibe.values())
# endregion


def caidas():
    print("carga del que más, con diez cada uno (lo normal es 1)")
    print(f"{'apagados':22}{'sin barajar':>12}{'barajando':>11}")
    for nombre, apagados in (("ninguno", ()), ("el 0", (0,)),
                             ("del 0 al 4", range(5)),
                             ("del 0 al 8", range(9))):
        print(f"{nombre:22}{caen(sin_barajar, apagados):12.2f}"
              f"{caen(por_rondas, apagados):11.2f}")


{"reparto": reparto, "caidas": caidas}[sys.argv[1]]()
