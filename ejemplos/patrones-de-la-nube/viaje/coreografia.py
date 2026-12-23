"""La misma compra con coordinador y sin él, contando lo que cuesta."""

import glob
import os

import saga
import servicios
from servicios import NoSePuede, Servicio


# region: coreografia
def reacciona(pasos, suceso):
    """Cada servicio oye lo que ha pasado y cuenta lo que ha hecho él."""
    que, numero = suceso
    if que == "hecho" and numero < len(pasos):
        servicio, cuanto = pasos[numero]
        try:
            servicio.cambia(f"ana-T{numero + 1}", cuanto)
            return "hecho", numero + 1
        except NoSePuede:
            return "deshecho", numero + 1
    if que == "deshecho" and numero > 1:
        servicio, cuanto = pasos[numero - 2]
        servicio.cambia(f"ana-C{numero - 1}", -cuanto)
        return "deshecho", numero - 1
    return None                          # no queda nadie a quien le toque
# endregion


def con_coordinador(pasos):
    """Cada paso son dos mensajes, la orden y la respuesta."""
    saga.Saga("ana", pasos).sigue()
    return 2 * len(llamadas)


def sin_coordinador(pasos):
    suceso, mensajes = ("hecho", 0), 0
    while suceso := reacciona(pasos, suceso):
        mensajes += 1
    return mensajes                      # el último es para Ana, que espera


llamadas, apuntes = [], []
cambia, apunta = Servicio.cambia, saga.Saga.apunta


def cambia_y_cuenta(self, clave, cuanto):
    llamadas.append(clave)
    return cambia(self, clave, cuanto)


def apunta_y_cuenta(self, *que):
    apuntes.append(que)
    return apunta(self, *que)


Servicio.cambia, saga.Saga.apunta = cambia_y_cuenta, apunta_y_cuenta

print(f"{'servicios':>9}  {'':16}{'':16}{'mensajes':>9}{'pasos':>7}{'apuntes':>9}")
for cuantos in 3, 6:
    for dinero, final in (500, "sale bien"), (200, "falla el último"):
        for manera in con_coordinador, sin_coordinador:
            for archivo in glob.glob("*.db"):
                os.remove(archivo)
            llamadas.clear(), apuntes.clear()
            pasos = [(Servicio(f"servicio{i}", 10), -1)
                     for i in range(1, cuantos)]
            pasos.append((Servicio("pagos", dinero), -300))
            mensajes = manera(pasos)
            print(f"{cuantos:9}  {final:16}{manera.__name__:16}{mensajes:9}"
                  f"{len(llamadas):7}{len(apuntes):9}")
for archivo in glob.glob("*.db"):
    os.remove(archivo)
