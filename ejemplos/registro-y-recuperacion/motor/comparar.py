from collections import Counter
from functools import partial

from cortar import nuevo_disco, prueba, trabaja
from motor import PAGINA, Motor
from recuperar import recupera
from sin_registro import Diario, Directo, Sombra

MANERAS = {
    "directo a su sitio": (Directo, Directo),
    "páginas sombra": (Sombra, Sombra),
    "diario": (Diario, Diario),
    "registro": (Motor, partial(recupera, caben=3)),
}


def cuenta(motor):
    """Qué escribe para hacer la historia entera, sin cortes."""
    disco, veces = nuevo_disco(), Counter()
    escribe, sincroniza = disco.escribe, disco.sincroniza

    def apunta(archivo, sitio, datos):
        que = "apuntes" if archivo == "registro" else "páginas"
        veces[que] += len(datos) >= PAGINA.size
        escribe(archivo, sitio, datos)

    def espera(archivo):
        veces["esperas"] += 1
        sincroniza(archivo)

    disco.escribe, disco.sincroniza = apunta, espera
    trabaja(motor(disco, 3), {"seguras": []})
    return veces


print(f"{'':18} {'un corte':>11} {'dos cortes':>14}"
      "  páginas  apuntes  esperas")
for nombre, (motor, arranca) in MANERAS.items():
    una, mal, dos, peor = prueba(arranca, motor, caben=3)
    v = cuenta(motor)
    print(f"{nombre:18} {mal:3} de {una:4} {peor:5} de {dos:5}"
          f"  {v['páginas']:7}  {v['apuntes']:7}  {v['esperas']:7}")
