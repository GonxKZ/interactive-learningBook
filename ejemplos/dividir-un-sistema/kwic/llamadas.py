"""Suma, en lo que ha anotado callgrind, las llamadas a Lineas y a Giros."""
import re
import sys

nombres, llamadas, destino = {}, 0, ""
for linea in open(sys.argv[1], encoding="utf-8"):
    if n := re.match(r"c?fn=\((\d+)\)(?: (.+))?", linea):
        if n[2]:
            nombres[n[1]] = n[2]
        if linea.startswith("c"):
            destino = nombres[n[1]]
    elif n := re.match(r"calls=(\d+)", linea):
        if re.match(r"(Lineas|Giros)::\w+\(", destino):
            llamadas += int(n[1])
    elif n := re.match(r"(?:summary|totals): (\d+)", linea):
        total = int(n[1])
print(f"{total / 1e6:.1f} millones{llamadas:12}".replace(".", ","))
