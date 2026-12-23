"""Treinta equipos y una tarea al día de cada uno."""

import hashlib
from collections import Counter

EQUIPOS = [f"equipo-{numero:02}" for numero in range(30)]


# region: interrogante
def elige(nombre, campo, cuantos):
    """Siempre lo mismo para la misma tarea, y repartido entre todas."""
    resumen = hashlib.sha256(f"{nombre}/{campo}".encode()).digest()
    return int.from_bytes(resumen[:8]) % cuantos


def cuando(nombre, minuto, hora):
    if minuto == "?":
        minuto = elige(nombre, "minuto", 60)
    if hora == "?":
        hora = elige(nombre, "hora", 24)
    return int(hora), int(minuto)
# endregion


for linea in "0 0 * * *", "? 0 * * *", "? ? * * *":
    minuto, hora, *_ = linea.split()
    horas = [cuando(equipo, minuto, hora) for equipo in EQUIPOS]
    print(f"{linea}   en el minuto con más, {max(Counter(horas).values()):2}"
          f"   en la hora con más, "
          f"{max(Counter(h for h, _ in horas).values()):2}")
print("equipo-07, con las dos interrogaciones:",
      "{:02}:{:02}".format(*cuando("equipo-07", "?", "?")))
