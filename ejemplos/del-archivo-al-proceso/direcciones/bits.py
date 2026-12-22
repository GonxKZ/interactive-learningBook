import subprocess
import sys

todas = {}
for vuelta in range(300):
    hecho = subprocess.run([sys.argv[1]], capture_output=True, text=True)
    for linea in hecho.stdout.splitlines():
        nombre, grupos = linea[:7], linea[7:].split()
        todas.setdefault(nombre, []).append(int("".join(grupos), 16))

for nombre, suyas in todas.items():
    bits = 0
    for direccion in suyas:
        bits |= direccion ^ suyas[0]
    texto = f"{bits:048b}"
    grupos = " ".join(texto[i : i + 12] for i in range(0, 48, 12))
    paginas = (max(suyas) - min(suyas)) // 4096
    print(f"{nombre:7}{grupos}  cambian {bits.bit_count()} en {paginas} páginas")
