import subprocess
import sys

primeras, cambian = {}, {}
for vuelta in range(300):
    salida = subprocess.run([sys.argv[1]], capture_output=True, text=True).stdout
    for linea in salida.splitlines():
        nombre, grupos = linea[:7], linea[7:].split()
        direccion = int("".join(grupos), 16)
        primera = primeras.setdefault(nombre, direccion)
        cambian[nombre] = cambian.get(nombre, 0) | (primera ^ direccion)

for nombre, bits in cambian.items():
    texto = f"{bits:048b}"
    grupos = " ".join(texto[i : i + 12] for i in range(0, 48, 12))
    print(f"{nombre:7}{grupos}  cambian {bits.bit_count()}")
