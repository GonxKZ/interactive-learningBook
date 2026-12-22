"""Enciende un Cortex-M4 en Unicorn 2.1.4 con un programa grabado en la flash y dice qué queda en la SRAM.

python emular.py programa.elf variable [variable …]

De cada variable enseña la primera palabra, y con «variable/4», sus 4 primeros bytes como texto. Cada encendido empieza con otro ruido en la SRAM. Unicorn ejecuta las instrucciones. El reinicio, que es leer
las dos primeras palabras de la flash, lo hace este archivo.
"""

import hashlib
import random
import struct
import sys

from unicorn import UC_ARCH_ARM, UC_HOOK_MEM_INVALID, UC_MODE_MCLASS, UC_MODE_THUMB, Uc, UcError
from unicorn.arm_const import UC_ARM_REG_LR, UC_ARM_REG_PC, UC_ARM_REG_SP, UC_CPU_ARM_CORTEX_M4

FLASH, SRAM = 0x08000000, 0x20000000
INSTRUCCIONES = 200_000

with open(sys.argv[1], "rb") as archivo:
    elf = archivo.read()


def tabla(donde, forma):
    """Las entradas de una tabla del ELF, según el puntero, el tamaño y el recuento de su cabecera."""
    inicio = struct.unpack_from("<I", elf, donde)[0]
    ancho, cuantas = struct.unpack_from("<HH", elf, 42 if donde == 28 else 46)
    return [struct.unpack_from(forma, elf, inicio + i * ancho) for i in range(cuantas)]


secciones = tabla(32, "<10I")
simbolos = next(s for s in secciones if s[1] == 2)
nombres = secciones[simbolos[6]][4]
direcciones = {}
for i in range(simbolos[4], simbolos[4] + simbolos[5], 16):
    nombre, valor = struct.unpack_from("<2I", elf, i)
    direcciones[elf[nombres + nombre:elf.index(0, nombres + nombre)].decode()] = valor


def encender(semilla):
    chip = Uc(UC_ARCH_ARM, UC_MODE_THUMB | UC_MODE_MCLASS)
    chip.ctl_set_cpu_model(UC_CPU_ARM_CORTEX_M4)
    chip.mem_map(FLASH, 128 * 1024, 5)  # se lee y se ejecuta, pero no se escribe
    chip.mem_map(SRAM, 8 * 1024)
    for tipo, sitio, _, fisica, bytes_ in tabla(28, "<5I"):
        if tipo == 1 and bytes_ and fisica < SRAM:  # lo que no va a la flash no sobrevive al apagado
            chip.mem_write(fisica, elf[sitio:sitio + bytes_])
    chip.mem_write(SRAM, random.Random(semilla).randbytes(8 * 1024))

    pila, inicio = struct.unpack("<2I", chip.mem_read(FLASH, 8))
    chip.reg_write(UC_ARM_REG_SP, pila)
    chip.reg_write(UC_ARM_REG_LR, 0xFFFFFFFF)
    fallo = []
    chip.hook_add(UC_HOOK_MEM_INVALID, lambda _, __, donde, *resto: fallo.append(donde) or False)
    try:
        chip.emu_start(inicio, 0xFFFFFFFE, count=INSTRUCCIONES)
    except UcError:
        if not fallo:
            fallo.append(chip.reg_read(UC_ARM_REG_PC))
    return chip, fallo


print(f"{hashlib.sha256(elf).hexdigest()}  {sys.argv[1]}")  # así lo lee sha256sum --check
for semilla in 1, 2, 3:
    chip, fallo = encender(semilla)
    final = [f"fallo en {fallo[0]:#010x}"] if fallo else []
    for pedido in sys.argv[2:]:
        nombre, _, letras = pedido.partition("/")
        nombre, _, resto = nombre.partition("+")
        leido = bytes(chip.mem_read(direcciones[nombre] + int(resto or 0), int(letras or 4)))
        valor = ascii(leido.rstrip(b"\0").decode("latin-1")) if letras else hex(int.from_bytes(leido, "little"))
        final.append(f"{nombre}{'+' + resto if resto else ''} = {valor}")
    print(f"encendido {semilla}: " + ", ".join(final))
