# Escribe el bucle de lo que ha compilado Java, desde donde vuelve el último salto hacia atrás.
import re
import subprocess
import sys

codigo = sys.stdin.read().split("[MachCode]")[1].split("[Exception Handler]")[0]
en_hexadecimal = re.findall(r"^ *0x[0-9a-f]+: ((?:[0-9a-f]{2,4}[ |]*)+)$", codigo, re.M)
open("codigo.bin", "wb").write(bytes.fromhex(re.sub(r"[ |]", "", "".join(en_hexadecimal))))
orden = "objdump -D -b binary -m i386:x86-64 -M intel --no-show-raw-insn codigo.bin"
texto = subprocess.run(orden.split(), capture_output=True, text=True).stdout
instrucciones = [(int(sitio, 16), que) for sitio, que in re.findall(r"^ *([0-9a-f]+):\t(.*?) *(?:#.*)?$", texto, re.M)]
for sitio, que in instrucciones:
    salto = re.fullmatch(r"jl +0x([0-9a-f]+)", que)
    if salto and int(salto[1], 16) < sitio:
        print("\n".join(q for s, q in instrucciones if int(salto[1], 16) <= s <= sitio))
        break
