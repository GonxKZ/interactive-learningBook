"""Enseña una anomalía paso a paso.

python ver.py "actualización perdida" RC 1 2 2 2 1 1
"""
import sys

from escenas import ANOMALIAS
from niveles import NIVELES, PROTOCOLOS
from sesiones import Sesion, vale

ANCHO = 38
escena, nivel, *orden = sys.argv[1:]
datos, programas = ANOMALIAS[escena]
almacen = (NIVELES | PROTOCOLOS)[nivel](datos)
sesiones = [Sesion(almacen, tx, p) for tx, p in enumerate(programas, 1)]


def corto(dato):
    if not isinstance(dato, dict):
        return str(dato)
    return ", ".join(f"{k.split('/')[-1]} {v}" for k, v in dato.items())


def cuenta(sesion):
    """Da un paso y dice qué ha pasado."""
    que = " ".join(map(str, sesion.paso or ["confirma"]))
    if not sesion.avanza():
        return f"{que}: espera"
    if sesion.fin == "aborta":
        return "aborta" if que == "aborta" else f"{que}: aborta"
    if que.startswith(("lee", "busca")):
        return f"{que}: {corto(sesion.visto[-1])}"
    return que


def dice(sesion, texto):
    print(" " * ANCHO * (sesion.tx - 1) + texto)


for tx in map(int, orden):
    if not sesiones[tx - 1].fin:
        dice(sesiones[tx - 1], cuenta(sesiones[tx - 1]))
while vivas := [s for s in sesiones if not s.fin]:
    ocurrido = [cuenta(s) for s in vivas]
    for sesion, texto in zip(vivas, ocurrido):
        if not texto.endswith("espera"):
            dice(sesion, texto)
    if all(texto.endswith("espera") for texto in ocurrido):
        dice(vivas[-1], "interbloqueo: aborta")
        vivas[-1].aborta("interbloqueo")
print("al final:", corto(almacen.datos))
if not vale(datos, programas, almacen, sesiones):
    print("de una en una no habría podido salir esto")
