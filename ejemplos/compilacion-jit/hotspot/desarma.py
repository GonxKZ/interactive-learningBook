# Java escribe en hexadecimal los bytes de lo que ha compilado, y objdump los pasa a instrucciones.
# «cuerpo» es el método entero, «bucle» es su último bucle, y «salida», el sitio al que salta el bucle si algo no cuadra.
import re
import subprocess
import sys

cual, parte = int(sys.argv[1]), sys.argv[2]
compilado = sys.stdin.read().split("Compiled method (c2)")[cual]
codigo = compilado.split("[MachCode]")[1].split("[Exception Handler]")[0]
en_hexadecimal = re.findall(r"^ *0x[0-9a-f]+: ((?:[0-9a-f]{2,4}[ |]*)+)$", codigo, re.M)
open("codigo.bin", "wb").write(bytes.fromhex(re.sub(r"[ |]", "", "".join(en_hexadecimal))))
orden = "objdump -D -b binary -m i386:x86-64 -M intel --no-show-raw-insn codigo.bin"
texto = subprocess.run(orden.split(), capture_output=True, text=True).stdout
instrucciones = re.findall(r"^ *([0-9a-f]+):\t(.*?) *(?:#.*)?$", texto, re.M)
donde = {sitio: i for i, (sitio, _) in enumerate(instrucciones)}


def busca(principio, desde=0):
    return next(i for i in range(desde, len(instrucciones)) if instrucciones[i][1].startswith(principio))


def destino(i):
    return donde[instrucciones[i][1].split()[1].removeprefix("0x")]


final = busca("add    rsp")
if parte == "cuerpo":
    for _, que in instrucciones[busca("jne") + 1 : final]:
        print(que)
elif parte == "bucle":
    for sitio, que in instrucciones[destino(final - 1) : final]:
        print(f"{sitio}:  {que}")
else:
    i = destino(busca("jne", destino(final - 1)))
    while not instrucciones[i][1].startswith("call"):
        que = instrucciones[i][1]
        if que.startswith("jmp"):
            i = destino(i)
        else:
            if not re.search("nop|xchg", que):
                print(que)
            i += 1
    print("call   vuelve-al-intérprete")
