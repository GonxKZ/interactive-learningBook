"""Ejecuta un programa para Cortex-M4 en Unicorn 2.1.4 y escribe lo que ha quedado en la SRAM.

python emular.py programa.elf variable [variable+bytes …]
"""

import hashlib
import random
import struct
import sys

from unicorn import UC_ARCH_ARM, UC_HOOK_MEM_INVALID, UC_MODE_MCLASS, UC_MODE_THUMB, Uc, UcError
from unicorn.arm_const import UC_ARM_REG_PC, UC_ARM_REG_SP, UC_CPU_ARM_CORTEX_M4

FLASH, SRAM = 0x08000000, 0x20000000
INSTRUCCIONES = 200_000

with open(sys.argv[1], "rb") as archivo:
    elf = archivo.read()


def tabla(donde, forma):
    """Las entradas de una tabla del ELF, según el puntero, el tamaño y el recuento de su cabecera."""
    inicio = struct.unpack_from("<I", elf, donde)[0]
    ancho, cuantas = struct.unpack_from("<HH", elf, 42 if donde == 28 else 46)
    return [struct.unpack_from(forma, elf, inicio + i * ancho) for i in range(cuantas)]


chip = Uc(UC_ARCH_ARM, UC_MODE_THUMB | UC_MODE_MCLASS)
chip.ctl_set_cpu_model(UC_CPU_ARM_CORTEX_M4)
chip.mem_map(FLASH, 128 * 1024, 5)  # se lee y se ejecuta, pero no se escribe
chip.mem_map(SRAM, 8 * 1024)
chip.mem_write(SRAM, random.Random(1).randbytes(8 * 1024))  # al encender, la SRAM trae cualquier cosa
for tipo, sitio, _, direccion, bytes_ in tabla(28, "<5I"):
    if tipo == 1 and bytes_:
        chip.mem_write(direccion, elf[sitio:sitio + bytes_])

pila, inicio = struct.unpack("<2I", chip.mem_read(FLASH, 8))
chip.reg_write(UC_ARM_REG_SP, pila)

fallos = []
chip.hook_add(UC_HOOK_MEM_INVALID, lambda _, __, direccion, *resto: fallos.append(direccion) or False)
try:
    chip.emu_start(inicio, 0xFFFFFFFE, count=INSTRUCCIONES)
except UcError:
    fallos.append(chip.reg_read(UC_ARM_REG_PC))

secciones = tabla(32, "<10I")
simbolos = next(s for s in secciones if s[1] == 2)
nombres = secciones[simbolos[6]][4]
direcciones = {}
for i in range(simbolos[4], simbolos[4] + simbolos[5], 16):
    nombre, valor = struct.unpack_from("<2I", elf, i)
    direcciones[elf[nombres + nombre:elf.index(0, nombres + nombre)].decode()] = valor

print(f"{hashlib.sha256(elf).hexdigest()}  {sys.argv[1]}")  # así lo lee sha256sum --check
if fallos:
    print(f"fallo al tocar {fallos[0]:#010x}, en la instrucción de {fallos[1]:#010x}")
for pedido in sys.argv[2:]:
    nombre, _, resto = pedido.partition("+")
    desde = direcciones[nombre] + int(resto or 0)
    print(f"{pedido}, en {desde:#010x}: {struct.unpack('<I', chip.mem_read(desde, 4))[0]:#x}")
