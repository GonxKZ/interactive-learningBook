"""Cuenta los productos que hay antes del último bucle de cada kernel, y lo que hay dentro."""
import re
import subprocess
import sys

sass = subprocess.run(["cuobjdump", "-sass", sys.argv[1]], capture_output=True, text=True, check=True).stdout
filas = {}
for kernel in sass.split("Function : ")[1:]:
    caben = re.match(r"_Z7mezclarILi(\d)", kernel)[1]
    lineas = [(int(donde, 16), que) for donde, que in re.findall(r"/\*([0-9a-f]{4})\*/ +(.*?) ;", kernel)]
    fin, salto = [(donde, que) for donde, que in lineas if re.match(r"@!?P\d BRA", que)][-1]
    inicio = int(salto.split("0x")[1], 16)
    nombres = [(donde, re.sub(r"^@\S+ ", "", que).split(".")[0].split()[0]) for donde, que in lineas]
    antes = [que for donde, que in nombres if donde < inicio]
    bucle = [que for donde, que in nombres if inicio <= donde <= fin]
    filas[caben] = [antes.count("FMUL"), *map(bucle.count, ("FMUL", "FFMA", "LDL", "STL"))]
print("bloques   antes del   dentro del bucle")
print("pedidos   bucle FMUL  FMUL  FFMA   LDL   STL")
for caben, cuentas in sorted(filas.items()):
    print(f"{caben:>4}{cuentas[0]:13d}   " + "".join(f"{n:6d}" for n in cuentas[1:]))
