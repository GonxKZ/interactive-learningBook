"""Ocho peticiones que Chrome 159 lanza a la vez a un servidor que tarda 200 ms en cada una.

chrome.txt tiene lo que apuntó el servidor: cuándo llegó cada una, por qué conexión y qué pedía.
"""

from pathlib import Path

TARDA, POR_LETRA = 200, 10

apuntes = [renglon.split() for renglon in Path("chrome.txt").read_text().splitlines()]
for conexion in sorted({conexion for _, conexion, _ in apuntes}, key=int):
    barra = ""
    for cuando, cual, ruta in apuntes:
        if cual == conexion:
            barra = barra.ljust(int(cuando) // POR_LETRA) + ruta[-1] * (TARDA // POR_LETRA)
    print(f"conexión {int(conexion) - 4}  {barra}")
tarde = [int(cuando) for cuando, _, _ in apuntes if int(cuando) > TARDA]
print(f"Dos piezas han tenido que esperar {tarde[0]} y {tarde[1]} ms.")
