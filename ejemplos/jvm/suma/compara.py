"""Estropea dos métodos al azar muchas veces y mira si el verificador pequeño y HotSpot están de acuerdo."""
import os, random, subprocess, sys
from collections import Counter
from clase import Clase
from instrucciones import NOMBRES
from verifica import juzga

azar = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 7)
os.makedirs("rotos", exist_ok=True)

def rompe(datos):
    """Cambia hasta cuatro bytes del código, y a veces la pila y las variables que pide."""
    en, largo, *_ = Clase(datos).codigo("suma")
    roto = bytearray(datos)
    for _ in range(azar.randint(1, 4)):
        roto[en + azar.randrange(largo)] = azar.choice([*NOMBRES, *range(16), 0xFF])
    if azar.random() < 0.1:
        roto[en - azar.choice([7, 5])] = azar.randrange(5)
    return bytes(roto)

pequeno = {}
for clase in ("Suma", "Vuelta"):
    datos = open(f"{clase}.class", "rb").read()
    cuantos = 0
    while cuantos < 2000:
        roto = rompe(datos)
        try:
            veredicto = juzga(roto) is None
        except Exception:         # hay instrucciones que el pequeño no conoce, y esas no cuentan
            continue
        nombre = f"{clase}-{cuantos:04}"
        open(f"rotos/{nombre}", "wb").write(roto)
        pequeno[nombre] = veredicto
        cuantos += 1

lineas = subprocess.run(["java", "Juez.java", "rotos"], capture_output=True, text=True).stdout.splitlines()
hotspot = {nombre: dice == "vale" for nombre, dice in map(str.split, lineas)}
cuentas = Counter((pequeno[nombre], hotspot[nombre]) for nombre in pequeno)
print("los dos dicen que vale:   ", cuentas[True, True])
print("los dos dicen que no vale:", cuentas[False, False])
print("no están de acuerdo:      ", cuentas[True, False] + cuentas[False, True])
for nombre in pequeno:
    if pequeno[nombre] != hotspot[nombre]:
        print("  ", nombre, "el pequeño:", juzga(open(f"rotos/{nombre}", "rb").read()) or "vale")
