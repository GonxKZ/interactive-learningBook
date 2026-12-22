"""Ejecuta nucleo.elf en Unicorn y cuenta, instrucción a instrucción, su tercer cambio de tarea.

Uso: PYTHONPATH=<carpeta de cortexm.py> python trazar.py nucleo.elf > traza.txt
"""
import hashlib
import sys

from capstone import CS_ARCH_ARM, CS_MODE_MCLASS, CS_MODE_THUMB, Cs
from cortexm import CortexM4
from unicorn import arm_const as a

elf = sys.argv[1]
cpu = CortexM4(elf)
nombres = {valor & ~1: nombre for nombre, valor in cpu.simbolos.items() if 0x08000000 <= valor < 0x08100000 and nombre[0] != "$"}
desarmar = Cs(CS_ARCH_ARM, CS_MODE_THUMB | CS_MODE_MCLASS)
MIRADOS = {"r0": a.UC_ARM_REG_R0, "r1": a.UC_ARM_REG_R1, "r2": a.UC_ARM_REG_R2, "r3": a.UC_ARM_REG_R3,
           "lr": a.UC_ARM_REG_LR, "msp": a.UC_ARM_REG_MSP, "psp": a.UC_ARM_REG_PSP}


def leer():
    return {nombre: cpu.leer(registro) for nombre, registro in MIRADOS.items()}


def donde(direccion):
    base = max((d for d in nombres if d <= direccion), default=0)
    return f"{nombres.get(base, '?')}+{direccion - base}"


def marco(cima, rotulos):
    for i, rotulo in enumerate(rotulos):
        print(f"      {cima + 4 * i:08x}  {rotulo:<5} {cpu.palabra(cima + 4 * i):08x}")


print(f"sha256 {hashlib.sha256(open(elf, 'rb').read()).hexdigest()}")
cpu.reiniciar()
cpu.andar(100_000, hasta=cpu.simbolos["SysTick_Handler"] & ~1)
for _ in range(2):  # los dos primeros cambios, sin contarlos
    cpu.andar(1)
    cpu.andar(100_000, hasta=cpu.simbolos["SysTick_Handler"] & ~1)

SALIENTE = ["r4", "r5", "r6", "r7", "r8", "r9", "r10", "r11", "lr"]
APILADAS = ["r0", "r1", "r2", "r3", "r12", "lr", "pc", "xpsr"]

print(f"\n[tic 3] el procesador estaba en {donde(cpu.palabra(leer()['psp'] + 24))}. Apila ocho palabras y salta")
print("\n   dirección  instrucción                                    qué cambia")
antes = leer()
cuantas = 0
while cpu.activa or cpu.pendientes:
    if not cpu.activa:
        print("[sale de SysTick_Handler y entra en PendSV_Handler]")
        cpu._entrar_si_toca()
        antes = leer()
    pc = cpu.siguiente & ~1
    orden = next(desarmar.disasm(bytes(cpu.uc.mem_read(pc, 4)), pc))
    if pc in nombres:
        print(f"{nombres[pc]}:")
    cpu.andar(1)
    cuantas += 1
    ahora = leer()
    cambios = " ".join(f"{n}={ahora[n]:08x}" for n in MIRADOS if ahora[n] != antes[n]) if cpu.activa else ""
    texto = f"{orden.mnemonic} {orden.op_str}".replace("sb, sl, fp", "r9, r10, r11")
    print(f"   {pc:08x}  {texto:<46} {cambios}".rstrip())
    antes = ahora
print(f"[sale de PendSV_Handler] ahora corre {donde(cpu.siguiente & ~1)}, tras {cuantas} instrucciones")

for nombre, lugar in (("tarea_a, dormida", 0), ("tarea_b, recién despertada", 1)):
    cima = cpu.palabra(cpu.simbolos["tareas"] + 4 * lugar)
    print(f"\n{nombre}: su cima es {cima:08x}")
    marco(cima, SALIENTE + APILADAS)

cpu.andar(997 * 1000)
print(f"\ntras {cpu.instrucciones} instrucciones: {cpu.palabra(cpu.simbolos['tics'])} tics")
vueltas = cpu.simbolos["vueltas"]
print(f"tarea_a ha dado {cpu.palabra(vueltas)} vueltas y tarea_b, {cpu.palabra(vueltas + 4)}")
