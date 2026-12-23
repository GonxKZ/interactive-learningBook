import sys

from capstone import CS_ARCH_ARM, CS_MODE_MCLASS, CS_MODE_THUMB, Cs
from cortexm import CortexM4

desensamblador = Cs(CS_ARCH_ARM, CS_MODE_THUMB | CS_MODE_MCLASS)
cpu = CortexM4(sys.argv[1])


def variables():
    valores = (f'{nombre} = {cpu.palabra(cpu.simbolos[nombre]):#x}' for nombre in ('latidos', 'encendido'))
    return ', '.join(valores)


def ensenar(cpu, direccion, tamano):
    codigo = bytes(cpu.uc.mem_read(direccion, tamano))
    for instruccion in desensamblador.disasm(codigo, direccion):
        print(f'{cpu.instrucciones:3}  {direccion:08x}  {instruccion.mnemonic} {instruccion.op_str}')


cpu.reiniciar()
cpu.al_ejecutar.append(ensenar)
cpu.al_escribir.append(lambda _cpu, donde, _bytes, valor: print(f'     [{donde:08x}] <- {valor:#x}'))
print('al encender:', variables())
cpu.andar(hasta=cpu.simbolos['main'])
print('al llegar a main:', variables())
cpu.andar(8)
print('ocho instrucciones después:', variables())
