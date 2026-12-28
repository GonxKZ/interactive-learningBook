"""Lo que hace falta para guardar y enseñar las fotos de todo el mundo."""

import sys

DIA = 24 * 60 * 60

# region: supuestos
PERSONAS = 10_000_000        # las que entran cada día
SUBEN = 0.2                  # fotos nuevas por persona y día
VEN = 100                    # fotos que ve cada una
GRANDE = 2_000_000           # bytes de una foto como sale del móvil
PANTALLA = 100_000           # bytes de la reducida, que es la que se ve
COPIAS = 3
PICO = 3                     # la hora punta, comparada con la media
# endregion


def con_puntos(numero):
    return f"{numero:,.0f}".replace(",", " ")


# region: cuentas
def cuentas():
    suben, ven = PERSONAS * SUBEN, PERSONAS * VEN
    return {
        "se suben por segundo": (suben / DIA, "fotos"),
        "se ven por segundo": (ven / DIA, "fotos"),
        "se ven en la hora punta": (ven * PICO / DIA, "fotos/s"),
        "entra por la red": (suben * GRANDE * 8 / DIA / 1e9, "Gb/s"),
        "sale en la hora punta":
            (ven * PANTALLA * 8 * PICO / DIA / 1e9, "Gb/s"),
        "se guarda al año":
            (suben * (GRANDE + PANTALLA) * COPIAS * 365 / 1e15, "PB"),
    }
# endregion


def servicio():
    for nombre, (cuanto, de_que) in cuentas().items():
        numero = con_puntos(cuanto) if cuanto >= 100 else f"{cuanto:.1f}"
        print(f"{nombre:26}{numero:>9} {de_que}")


# region: piezas
DISCO = 20e12                # bytes de un disco de 20 TB
SALTOS = 100                 # lecturas al azar por segundo, si gira
ENLACE = 10e9                # bits por segundo de un servidor
EN_CACHE = 0.95              # de cada cien, las que no llegan al disco


def piezas():
    cuanto = {nombre: valor for nombre, (valor, _) in cuentas().items()}
    punta = cuanto["se ven en la hora punta"]
    return {
        "discos, por lo que ocupan, el primer año":
            cuanto["se guarda al año"] * 1e15 / DISCO,
        "discos, por las lecturas": punta / SALTOS,
        "y si 95 de cada 100 están en memoria":
            punta * (1 - EN_CACHE) / SALTOS,
        "enlaces de 10 Gb/s":
            cuanto["sale en la hora punta"] * 1e9 / ENLACE,
        "GB para apuntar dónde está cada foto del año":
            PERSONAS * SUBEN * 365 * 16 / 1e9,
    }
# endregion


def maquinas():
    for nombre, cuanto in piezas().items():
        print(f"{nombre:46}{cuanto:7.1f}")


{"servicio": servicio, "maquinas": maquinas}[sys.argv[1]]()
