# Java escribe en hexadecimal los bytes de lo que ha compilado, y objdump los pasa a instrucciones.
import re
import subprocess
import sys

# De todo el método se enseña lo que toca al campo: desde la instrucción que empieza así hasta la que empieza así.
TROZOS = {
    "pon": [("cmp BYTE PTR [r15", "mov"), ("mov r11d,DWORD PTR [rsi", "jmp")],
    "lee": [("mov rax,QWORD PTR [rsi", "add rsp")],
}

codigo = sys.stdin.read().split("[MachCode]")[1].split("[Exception Handler]")[0]
en_hexadecimal = re.findall(r"^ *0x[0-9a-f]+: ((?:[0-9a-f]{2,4}[ |]*)+)$", codigo, re.M)
open("codigo.bin", "wb").write(bytes.fromhex(re.sub(r"[ |]", "", "".join(en_hexadecimal))))
orden = "objdump -D -b binary -m i386:x86-64 -M intel --no-show-raw-insn codigo.bin"
texto = subprocess.run(orden.split(), capture_output=True, text=True).stdout
instrucciones = re.findall(r"^ *[0-9a-f]+:\t(.*?) *(?:#.*)?$", texto, re.M)


def la_primera(principio, desde=0):
    return next(i for i, que in enumerate(instrucciones) if i >= desde and re.sub(" +", " ", que).startswith(principio))


trozos = []
for principio, final in TROZOS[sys.argv[1]]:
    desde = la_primera(principio)
    trozos.append("\n".join(instrucciones[desde : la_primera(final, desde + 1)]))
print("\n\n".join(trozos))
