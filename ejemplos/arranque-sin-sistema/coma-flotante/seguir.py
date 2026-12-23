import struct
import sys

from cortexm import CortexM4, ErrorDelPrograma

cpu = CortexM4(sys.argv[1])
cpu.reiniciar()
try:
    cpu.andar(1000)
except ErrorDelPrograma as error:
    print('fallo:', error)
else:
    (area,) = struct.unpack('<f', cpu.palabra(cpu.simbolos['area']).to_bytes(4, 'little'))
    print('area =', area)
