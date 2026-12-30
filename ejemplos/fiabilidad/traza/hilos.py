"""Una tarea hecha en otro hilo, sin el contexto y con él."""

from concurrent.futures import ThreadPoolExecutor

from trazas import aqui, contexto


# region: envuelve
def envuelve(tarea):
    """La tarea se lleva el contexto de quien la manda."""
    suyo = contexto()

    def con_contexto():
        antes = contexto()
        aqui.tramo = suyo
        try:
            return tarea()
        finally:
            aqui.tramo = antes
    return con_contexto
# endregion


def cual():
    tramo = contexto()
    return f"{tramo['traza']:x}" if tramo else "ninguna"


# region: prueba
with ThreadPoolExecutor(1) as grupo:
    aqui.tramo = {"traza": 0xCAFE, "tramo": 1}
    print("en el hilo de la petición", cual())
    print("en el del grupo          ", grupo.submit(cual).result())
    print("mandada con envuelve     ", grupo.submit(envuelve(cual)).result())
    print("la siguiente del grupo   ", grupo.submit(cual).result())
# endregion
