"""Una biblioteca de trazas pequeña y las máquinas que la usan."""

import random
import threading

azar = random.Random(2010)
ahora = 0.0                                  # milisegundos de verdad
ADELANTA = {"A": 0, "B": 3, "C": -40, "D": 15, "E": 0}   # cada reloj
apuntes = []                                 # lo que escribe cada máquina

# region: contexto
aqui = threading.local()                     # lo que hace este hilo


def contexto():
    return getattr(aqui, "tramo", None)
# endregion


def apunta(maquina, tramo, suceso):
    apuntes.append({**tramo, "maquina": maquina, "suceso": suceso,
                    "hora": ahora + ADELANTA[maquina]})


# region: llamar
def llamar(maquina, metodo):
    """Una llamada remota. El contexto viaja con ella en la cabecera."""
    padre = contexto()
    tramo = {
        "traza": padre["traza"] if padre else azar.getrandbits(64),
        "tramo": azar.getrandbits(64),
        "padre": padre["tramo"] if padre else None,
        "nombre": f"{maquina}.{metodo.__name__}",
    }
    if padre:
        apunta(aqui.maquina, tramo, "pide")
        pasa(1)                              # la red de ida
    atiende(maquina, metodo, cabecera=tramo)
    if padre:
        pasa(1)                              # y la de vuelta
        apunta(aqui.maquina, tramo, "tiene")


def atiende(maquina, metodo, cabecera):
    antes = dict(vars(aqui))
    aqui.tramo, aqui.maquina = cabecera, maquina
    apunta(maquina, cabecera, "recibe")
    metodo()                                 # aquí no se sabe de trazas
    apunta(maquina, cabecera, "contesta")
    vars(aqui).clear()
    vars(aqui).update(antes)
# endregion


def pasa(ms):
    global ahora
    ahora += ms


def a_la_vez(*llamadas):
    """Empiezan todas en el mismo momento y se espera a la última."""
    global ahora
    empieza, acaban = ahora, []
    for llamada in llamadas:
        ahora = empieza
        llamada()
        acaban.append(ahora)
    ahora = max(acaban)
