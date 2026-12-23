"""Cuenta qué instrucciones hay en el último bucle de cada kernel del cubin."""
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
    bucle = [re.sub(r"^@\S+ ", "", que).split(".")[0].split()[0] for donde, que in lineas if inicio <= donde <= fin]
    filas[caben] = [bucle.count("FFMA"), bucle.count("LDL"), bucle.count("STL")]
print("pedidos   FFMA   LDL   STL")
for caben, cuentas in sorted(filas.items()):
    print(f"{caben:>4}" + "".join(f"{n:7d}" if i == 0 else f"{n:6d}" for i, n in enumerate(cuentas)).replace("   ", "   ", 1))
