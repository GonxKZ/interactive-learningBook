"""Sigue los programas de esta carpeta instrucción a instrucción.

Uso: cortexm trazar.py led | esperar
Unicorn ejecuta las instrucciones. Los periféricos son memoria, y la letra que llega la pone este archivo.
"""

import sys

from capstone import CS_ARCH_ARM, CS_MODE_MCLASS, CS_MODE_THUMB, Cs
from cortexm import CortexM4

PERIFERICOS = range(0x40000000, 0x40100000)
SR, RXNE = 0x40013800, 1 << 5
desensamblador = Cs(CS_ARCH_ARM, CS_MODE_THUMB | CS_MODE_MCLASS)


def instruccion(cpu, direccion, tamano=4):
    return next(desensamblador.disasm(bytes(cpu.uc.mem_read(direccion, tamano)), direccion))


def led():
    print("== led.elf: cada instrucción de main, y lo que sale por el bus")
    cpu = CortexM4("led.elf")
    cpu.reiniciar()
    cpu.andar(hasta=cpu.simbolos["main"])
    fila, accesos = [], []

    def soltar():
        if fila:
            print((fila.pop() + "  ".join(accesos)).rstrip())
        accesos.clear()

    def ejecuta(cpu, direccion, tamano):
        soltar()
        una = instruccion(cpu, direccion, tamano)
        fila.append(f"{direccion:08x}  {una.mnemonic:6} {una.op_str:22}")

    def lee(cpu, direccion, _):
        if direccion in PERIFERICOS:
            accesos.append(f"lee {direccion:#010x} y da {cpu.palabra(direccion):#010x}")

    def escribe(_, direccion, _tamano, valor):
        if direccion in PERIFERICOS:
            accesos.append(f"escribe {valor:#010x} en {direccion:#010x}")

    cpu.al_ejecutar.append(ejecuta)
    cpu.al_leer.append(lee)
    cpu.al_escribir.append(escribe)
    cpu.andar(100, hasta=cpu.simbolos["Reset_Handler"] + 4)
    soltar()


def esperar(nombre):
    print(f"== {nombre}.elf: RXNE se pone a 1 cuando van 1000 instrucciones")
    cpu = CortexM4(f"{nombre}.elf")
    cpu.reiniciar()
    lecturas = []
    cpu.al_leer.append(lambda cpu, direccion, _: direccion == SR and lecturas.append(cpu.instrucciones))
    cpu.andar(1000)
    cpu.poner_palabra(SR, RXNE)
    vuelta = cpu.simbolos["main"] + 4
    cpu.andar(100_000, hasta=vuelta)
    print(f"lecturas de USART1_SR: {len(lecturas)}")
    if cpu.siguiente & ~1 == vuelta:
        print(f"esperar() vuelve en la instrucción {cpu.instrucciones}")
    else:
        una = instruccion(cpu, cpu.siguiente & ~1)
        print(f"tras {cpu.instrucciones} instrucciones sigue en {una.address:08x}: {una.mnemonic} {una.op_str}")


if sys.argv[1] == "led":
    led()
else:
    esperar("esperar-sin")
    print()
    esperar("esperar-con")
