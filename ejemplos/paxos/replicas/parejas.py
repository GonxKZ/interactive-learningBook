"""Dos servidores que se vigilan. Si uno no oye al otro, lo manda apagar y
se queda de jefe."""

from collections import defaultdict
from itertools import product


# region: pareja
def pareja(red):
    """`red` dice qué mensajes llegan, según quién los manda. Al empezar
    manda el 1. Devuelve quiénes acaban creyendo que mandan."""
    encendidos, mandan = {1, 2}, {1}
    ordenes = []
    for yo, otro in (1, 2), (2, 1):
        if not red["latido", otro]:
            ordenes.append((yo, otro))      # los dos a la vez
    for yo, otro in ordenes:
        mandan.add(yo)
        if red["apágate", yo]:
            encendidos.discard(otro)
    return mandan & encendidos
# endregion


MENSAJES = [(que, de) for que in ("latido", "apágate") for de in (1, 2)]
acaban = defaultdict(list)
for llegan in product((True, False), repeat=4):
    red = dict(zip(MENSAJES, llegan))
    pierde = [f"{que} del {de}" for (que, de) in MENSAJES
              if not red[que, de]]
    # Una orden que no se ha dado tampoco se puede perder.
    if any(que == "apágate" and red["latido", 3 - de]
           for que, de in MENSAJES if not red[que, de]):
        continue
    acaban[len(pareja(red))].append(", ".join(pierde) or "nada")

for cuantos, titulo in ((1, "manda uno"), (2, "mandan los dos"),
                        (0, "no queda ninguno")):
    print(titulo)
    for pierde in acaban[cuantos]:
        print(f"   se pierde: {pierde}")
