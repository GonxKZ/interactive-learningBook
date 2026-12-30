# Java escribe en hexadecimal los bytes de lo que ha compilado, y objdump los pasa a instrucciones.
import re
import subprocess
import sys

codigo = sys.stdin.read().split("[MachCode]")[1].split("[Exception Handler]")[0]
en_hexadecimal = re.findall(r"^ *0x[0-9a-f]+: ((?:[0-9a-f]{2,4}[ |]*)+)$", codigo, re.M)
open("codigo.bin", "wb").write(bytes.fromhex(re.sub(r"[ |]", "", "".join(en_hexadecimal))))
orden = "objdump -D -b binary -m i386:x86-64 -M intel --no-show-raw-insn codigo.bin"
texto = subprocess.run(orden.split(), capture_output=True, text=True).stdout
instrucciones = re.findall(r"^ *[0-9a-f]+:\t(.*?) *(?:#.*)?$", texto, re.M)
desde = next(i for i, que in enumerate(instrucciones) if que.startswith("jne")) + 1
hasta = next(i for i, que in enumerate(instrucciones) if que.startswith("add    rsp"))
print("\n".join(instrucciones[desde:hasta]))
