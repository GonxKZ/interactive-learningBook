"""El número con el que cada uno escribe la suma de dos `float`, sacado de lo que han dejado los demás pasos."""

import dis
import re
import struct
import subprocess

clase = open("Suma.class", "rb").read()
faload = clase.index(bytes([0x2A, 0x1C, 0x30]))  # aload_0, iload_2, faload
spirv = open("suma.spv", "rb").read()
palabras = struct.unpack(f"<{len(spirv) // 4}I", spirv)
cinco = [p & 0xFFFF for p in palabras if p >> 16 == 5]


def salida(*orden):
    return subprocess.run(orden, capture_output=True, text=True).stdout


addss = re.search(r"f3 0f (\w\w) \w\w\s+addss", salida("objdump", "-d", "suma.o"))
fadd = re.search(r"FADD.*/\* 0x\w{13}(\w{3}) \*/", salida("cuobjdump", "-sass", "suma.cubin"))
binaria = next(i for i in dis.get_instructions(compile("s += v", "", "exec")) if i.opname == "BINARY_OP")

print(f"en el texto   {ord('+'):#x}")
print(f"JVM           {clase[faload + 3]:#x}")
print(f"CPython       {binaria.opcode:#x}")
print(f"SPIR-V        {129:#x}" if 129 in cinco else "SPIR-V        no está")
print(f"x86-64        0x{addss[1]}")
print(f"RTX 4070      0x{fadd[1]}")
