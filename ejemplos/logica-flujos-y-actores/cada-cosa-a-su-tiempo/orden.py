"""Ejecuta cada línea cuando tiene todos sus datos, sin mirar en qué sitio está escrita."""
import re

programa = """
total    = base + impuesto - rebaja
impuesto = base * 21 / 100
rebaja   = base / 10
base     = precio * cantidad
precio   = 50
cantidad = 4
"""

lineas = dict(re.split(r"\s*=\s*", linea) for linea in programa.strip().splitlines())
valores = {}
turno = 0
while lineas:
    turno += 1
    listas = [n for n, cuenta in lineas.items() if set(re.findall(r"[a-z]+", cuenta)) <= valores.keys()]
    nuevos = {nombre: eval(lineas.pop(nombre), {}, valores) for nombre in listas}
    valores |= nuevos
    print(f"turno {turno}:", ", ".join(f"{n} = {v:g}" for n, v in nuevos.items()))
