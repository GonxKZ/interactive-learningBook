"""Lo que hace el permiso que da memcached a quien no encuentra algo."""

import random
import sys
from itertools import permutations


# region: cache
class Cache:
    """Una sola clave. Con `permisos`, para guardar hay que enseñar el
    que se dio al fallar, y borrar la clave lo anula."""

    def __init__(self, permisos):
        self.permisos, self.valor, self.vale, self.dados = (
            permisos, None, None, 0)

    def mira(self):
        if self.valor is not None:
            return self.valor, None
        self.dados += 1
        if self.vale is None:
            self.vale = self.dados
            return None, self.vale
        return None, None                    # otro lo está trayendo ya

    def guarda(self, valor, permiso):
        if not self.permisos or (permiso and permiso == self.vale):
            self.valor, self.vale = valor, None

    def borra(self):
        self.valor = self.vale = None
# endregion


# region: pasos
def lee(mundo, cache):
    valor, permiso = cache.mira()
    yield
    if valor is None and (permiso or not cache.permisos):
        leido = mundo["base"]
        yield
        cache.guarda(leido, permiso)
    yield


def escribe(valor):
    def pasos(mundo, cache):
        mundo["base"] = valor
        yield
        cache.borra()
        yield
    return pasos
# endregion


def ordenes(quienes, permisos):
    """En cuántos órdenes acaba la caché con algo que no es lo que hay
    en la base."""
    turnos = [n for n, (_, pasos) in enumerate(quienes)
              for _ in range(pasos)]
    mal, todos = 0, set(permutations(turnos))
    for orden in todos:
        mundo, cache = {"base": "vieja"}, Cache(permisos)
        van = [quien(mundo, cache) for quien, _ in quienes]
        for turno in orden:
            next(van[turno], None)
        mal += cache.valor not in (None, mundo["base"])
    return mal, len(todos)


def viejos():
    print("órdenes en los que se queda dentro un valor viejo")
    for nombre, quienes in (
        ("uno lee y otro escribe", [(lee, 3), (escribe("nueva"), 2)]),
        ("dos leen y dos escriben", [
            (lee, 3), (lee, 3), (escribe("nueva"), 2),
            (escribe("otra"), 2)]),
    ):
        (sin, todos), (con, _) = (
            ordenes(quienes, permisos) for permisos in (False, True))
        print(f"{nombre:26}sin permiso {sin:5} de {todos:5}"
              f"   con permiso {con} de {todos}")


# region: manada
def manada(cada, segundos=60, leen=2, tarda=50):
    """Una clave que se lee `leen` veces por milisegundo y se cambia una
    vez por segundo. Se da un permiso cada `cada` milisegundos como
    mucho, o ninguno hace falta si es None."""
    al_dia, vuelve, ultimo = True, None, -1_000_000
    consultas = viejas = 0
    for ahora in range(segundos * 1000):
        if ahora % 1000 == 500:              # alguien la cambia
            al_dia, vuelve = False, None
        if vuelve == ahora:                  # y llega de la base
            al_dia, vuelve = True, None
        for _ in range(leen):
            if al_dia:
                continue
            if cada is None:
                consultas += 1
                vuelve = vuelve or ahora + tarda
            elif vuelve is None and ahora - ultimo >= cada:
                consultas += 1
                ultimo, vuelve = ahora, ahora + tarda
            else:
                viejas += 1                  # se lleva el de antes
    return consultas, 100 * viejas / (segundos * 1000 * leen)
# endregion


def estampida():
    print("en un minuto, con 2000 lecturas por segundo y un cambio"
          " cada segundo")
    print(f"{'':28}{'consultas a la base':>20}{'se llevan el viejo':>20}")
    for nombre, cada in (("todos van a la base", None),
                         ("uno cada vez", 0),
                         ("uno cada diez segundos", 10_000)):
        consultas, viejas = manada(cada)
        print(f"{nombre:28}{consultas:20}{viejas:18.1f} %")


{"viejos": viejos, "estampida": estampida}[sys.argv[1]]()
