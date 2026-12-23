"""Estropea `suma` al azar muchas veces y mira si el verificador pequeño y HotSpot están de acuerdo."""
import os, random, subprocess
from collections import Counter
from clase import Clase
from instrucciones import NOMBRES
from verifica import juzga

datos = open("Suma.class", "rb").read()
en, largo, *_ = Clase(datos).codigo("suma")
azar = random.Random(7)
os.makedirs("rotos", exist_ok=True)

pequeno = {}
while len(pequeno) < 4000:
    roto = bytearray(datos)
    for _ in range(azar.randint(1, 4)):
        roto[en + azar.randrange(largo)] = azar.choice([*NOMBRES, *range(16)])
    try:
        veredicto = juzga(bytes(roto)) is None
    except Exception:             # hay instrucciones que el pequeño no conoce, y esas no cuentan
        continue
    nombre = f"{len(pequeno):04}"
    open(f"rotos/{nombre}", "wb").write(roto)
    pequeno[nombre] = veredicto

lineas = subprocess.run(["java", "Juez.java", "rotos"], capture_output=True, text=True).stdout.splitlines()
hotspot = {nombre: dice == "vale" for nombre, dice in map(str.split, lineas)}
cuentas = Counter((pequeno[nombre], hotspot[nombre]) for nombre in pequeno)
print("los dos dicen que vale:   ", cuentas[True, True])
print("los dos dicen que no vale:", cuentas[False, False])
print("no están de acuerdo:      ", cuentas[True, False] + cuentas[False, True])
