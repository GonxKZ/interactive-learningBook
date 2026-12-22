import sys

from cortexm import CortexM4

VTOR = 0xE000ED08
cpu = CortexM4(sys.argv[1])


def al_cambiar(_cpu, donde, _bytes, valor):
    if donde == VTOR:
        print(f'VTOR pasa a valer {valor:#010x}, con {tics()}')


def tics():
    una, otra = (cpu.palabra(cpu.simbolos[nombre]) for nombre in ('con_la_de_la_flash', 'con_la_copia'))
    return f'{una} tics de la primera función y {otra} de la otra'


cpu.reiniciar()
cpu.al_escribir.append(al_cambiar)
cpu.andar(20_000)
print('al final hay', tics())
