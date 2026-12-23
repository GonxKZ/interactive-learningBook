"""Lo que le llega a la base de datos del fondo cuando deja de contestar."""

import sys


class NoContesta(Exception):
    pass


class NoReintentes(NoContesta):
    """El de abajo ya ha insistido, o ha dicho que está sobrecargado."""


# region: capas
def base_de_datos(cuenta):
    cuenta["llamadas"] += 1
    raise NoContesta


def capa(la_de_abajo, intentos, avisa=False):
    """Un servicio que llama al siguiente y vuelve a probar si falla."""
    def atiende(cuenta):
        for _ in range(intentos):
            try:
                return la_de_abajo(cuenta)
            except NoReintentes:
                raise
            except NoContesta:
                pass
        raise NoReintentes if avisa else NoContesta
    return atiende


def llamadas(intentos_de_cada_capa, avisa=False):
    """De la que está más arriba a la que habla con la base de datos."""
    servicio = base_de_datos
    for intentos in reversed(intentos_de_cada_capa):
        servicio = capa(servicio, intentos, avisa)
    cuenta = {"llamadas": 0}
    try:
        servicio(cuenta)
    except NoContesta:
        pass
    return cuenta["llamadas"]
# endregion


def todas():
    print("capas  tres intentos en cada una")
    for capas in range(1, 6):
        print(f"{capas:5} {llamadas([3] * capas):15}")
    print("solo insiste la de arriba:", llamadas([3, 1, 1, 1, 1]))
    print("solo insiste la de abajo:", llamadas([1, 1, 1, 1, 3]))
    print("insisten todas, y la de abajo avisa:",
          llamadas([3] * 5, avisa=True))


# region: presupuesto
def con_presupuesto(capas, intentos, peticiones=100_000):
    """Cada capa puede repetir una de cada diez de las que recibe."""
    recibe = peticiones
    for _ in range(capas):
        reintentos = min(recibe * (intentos - 1), recibe // 10)
        recibe += reintentos
    return recibe / peticiones
# endregion


def presupuesto():
    print("capas   sin presupuesto   con un 10 %")
    for capas in range(1, 6):
        print(f"{capas:5} {3 ** capas:12} veces"
              f" {con_presupuesto(capas, 3):8.2f} veces")


{"todas": todas, "presupuesto": presupuesto}[sys.argv[1]]()
