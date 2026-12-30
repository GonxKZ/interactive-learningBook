"""Matar un programa en el punto que se quiera y volverlo a arrancar."""

import os

quedan = None


# region: corte
def aqui_se_puede_cortar():
    global quedan
    if quedan is not None:
        quedan -= 1
        if quedan == 0:
            os._exit(1)          # sin avisar y sin cerrar nada


def cortando_en(punto, programa):
    """Dice si lo ha matado. Más allá del último punto, acaba solo."""
    global quedan
    hijo = os.fork()
    if hijo == 0:
        quedan = punto
        programa()
        os._exit(0)
    return os.waitstatus_to_exitcode(os.waitpid(hijo, 0)[1]) == 1
# endregion
