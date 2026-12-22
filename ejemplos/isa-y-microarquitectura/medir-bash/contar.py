import subprocess
import sys
from collections import Counter

orden = ["objdump", "-d", "-w", sys.argv[1]]
texto = subprocess.run(orden, capture_output=True, text=True, check=True).stdout

longitudes = Counter()
nombres = Counter()
for linea in texto.splitlines():
    columnas = linea.split("\t")  # dirección, bytes, instrucción
    if len(columnas) == 3:
        longitudes[len(columnas[1].split())] += 1
        nombres[columnas[2].split()[0]] += 1

total = longitudes.total()
if sys.argv[2] == "longitudes":
    print(f"{total} instrucciones")
    for bytes_, veces in sorted(longitudes.items()):
        print(f"{bytes_:2} bytes {veces:6}  {100 * veces / total:4.1f} %")
else:
    print(f"{len(nombres)} nombres distintos")
    acumulado = 0
    for puesto, (nombre, veces) in enumerate(nombres.most_common(30), start=1):
        acumulado += veces
        if puesto <= 10 or puesto in (20, 30):
            print(f"{puesto:2} {nombre:7} {veces:6}  van {100 * acumulado / total:4.1f} %")
