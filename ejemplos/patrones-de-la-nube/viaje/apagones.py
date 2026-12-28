"""La misma saga, matada en todos los puntos donde se puede matar."""

import glob
import os

from corte import cortando_en
from saga import Saga
from servicios import Servicio


def viaje(dinero, con_clave):
    for archivo in glob.glob("*.db"):
        os.remove(archivo)
    vuelos = Servicio("vuelos", 10, con_clave)
    hoteles = Servicio("hoteles", 10, con_clave)
    pagos = Servicio("pagos", dinero, con_clave)
    return Saga("ana", [(vuelos, -1), (hoteles, -1), (pagos, -300)])


def como_queda(saga):
    return tuple(servicio.hay() for servicio, _ in saga.pasos)


# region: todos
def prueba(dinero, con_clave):
    saga = viaje(dinero, con_clave)
    saga.sigue()
    bien = como_queda(saga)              # sin ningún corte
    cortes, mal = 0, []
    while True:
        saga = viaje(dinero, con_clave)
        if not cortando_en(cortes + 1, saga.sigue):
            return bien, cortes, mal
        cortes += 1
        saga.sigue()                     # vuelve a arrancar
        if como_queda(saga) != bien:
            mal.append(como_queda(saga))
# endregion


print("asientos, habitaciones, euros  cortes   mal")
for dinero in 500, 200:
    for con_clave in False, True:
        bien, cortes, mal = prueba(dinero, con_clave)
        print(f"{bien!s:16}{'con' if con_clave else 'sin'} clave"
              f"{cortes:12}{len(mal):6}   {mal[0] if mal else ''}")
for archivo in glob.glob("*.db"):
    os.remove(archivo)
