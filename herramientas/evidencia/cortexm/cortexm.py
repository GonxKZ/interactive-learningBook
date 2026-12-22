"""
Un Cortex-M4 mínimo para seguir un programa sin placa. Las instrucciones las ejecuta Unicorn, con el código de
QEMU; este archivo pone alrededor lo justo para que un programa arranque y reciba interrupciones.

    from cortexm import CortexM4

    cpu = CortexM4('programa.elf')
    cpu.reiniciar()
    cpu.andar(hasta=cpu.simbolos['main'])       # hasta llegar a main
    cpu.palabra(cpu.simbolos['cuenta'])         # el valor de una variable global
    cpu.poner_palabra(0x40020010, 1 << 5)       # hacer de periférico: el programa lo leerá
    cpu.pedir(6)                                # un periférico pide la interrupción 6

Quién hace cada cosa, porque un capítulo que enseñe un resultado tiene que decirlo:

- Unicorn: cada instrucción Thumb-2, los registros, las banderas, MSP, PSP, CONTROL, PRIMASK y la memoria con
  sus permisos.
- Este arnés: el reinicio, la flash repetida en la dirección 0 como en los STM32, la entrada y la salida de las
  excepciones, SysTick, el bit PENDSVSET y svc. Es un modelo escrito siguiendo el manual. No demuestra cómo se
  porta un chip.
- Nadie: el tiempo (se cuentan instrucciones, no ciclos), las prioridades y el anidamiento de excepciones, la
  FPU en las excepciones, la MPU, HardFault, el DMA y los periféricos.
"""

import random
import struct

from unicorn import (
    UC_ARCH_ARM,
    UC_HOOK_CODE,
    UC_HOOK_INTR,
    UC_HOOK_MEM_READ,
    UC_HOOK_MEM_WRITE,
    UC_MODE_MCLASS,
    UC_MODE_THUMB,
    UC_PROT_EXEC,
    UC_PROT_READ,
    Uc,
    UcError,
)
from unicorn import arm_const as a

FLASH, SRAM, PERIFERICOS, PPB = 0x08000000, 0x20000000, 0x40000000, 0xE0000000
UN_MIB = 0x100000
SYST_CSR, SYST_RVR, SYST_CVR = 0xE000E010, 0xE000E014, 0xE000E018
ICSR, VTOR = 0xE000ED04, 0xE000ED08
PENDSVSET = 1 << 28
SVCALL, PENDSV, SYSTICK, PRIMERA_IRQ = 11, 14, 15, 16

# r0 a r12, sp, lr y pc.
R = [getattr(a, f'UC_ARM_REG_R{i}') for i in range(13)] + [a.UC_ARM_REG_SP, a.UC_ARM_REG_LR, a.UC_ARM_REG_PC]
# Lo que apila el procesador al entrar en una excepción, además de la dirección de vuelta y de xPSR.
APILADOS = [R[0], R[1], R[2], R[3], R[12], R[14]]

# Números de excepción con los que QEMU avisa a Unicorn.
QEMU_SVC, QEMU_VUELTA = 2, 8

LOAD, SYMTAB, ARM = 1, 2, 40


class ErrorDelPrograma(RuntimeError):
    """El programa ha hecho algo que en una placa acabaría en un HardFault, o este arnés no lo sabe hacer."""


def leer_elf(ruta):
    with open(ruta, 'rb') as archivo:
        contenido = archivo.read()
    if contenido[:5] != b'\x7fELF\x01' or struct.unpack_from('<H', contenido, 18)[0] != ARM:
        raise ErrorDelPrograma(f'{ruta} no es un ejecutable ELF de 32 bits para ARM')
    return contenido


def segmentos(elf):
    """(dirección física, bytes) de cada segmento con contenido: lo que se graba en la flash."""
    (tabla,) = struct.unpack_from('<I', elf, 28)
    tamano, cuantos = struct.unpack_from('<HH', elf, 42)
    for cual in range(cuantos):
        tipo, en_el_archivo, _, fisica, bytes_ = struct.unpack_from('<5I', elf, tabla + cual * tamano)
        if tipo == LOAD and bytes_:
            yield fisica, elf[en_el_archivo : en_el_archivo + bytes_]


def simbolos(elf):
    """El valor de cada nombre de la tabla de símbolos. El de una función, sin el bit que dice que es Thumb."""
    (tabla,) = struct.unpack_from('<I', elf, 32)
    tamano, cuantos = struct.unpack_from('<HH', elf, 46)
    secciones = [struct.unpack_from('<10I', elf, tabla + cual * tamano) for cual in range(cuantos)]
    encontrados = {}
    for _, tipo, _, _, inicio, bytes_, enlazada, *_ in secciones:
        if tipo != SYMTAB:
            continue
        textos = secciones[enlazada][4]
        for sitio in range(inicio, inicio + bytes_, 16):
            nombre, valor, _, info = struct.unpack_from('<IIIB', elf, sitio)
            if nombre:
                texto = elf[textos + nombre : elf.index(0, textos + nombre)].decode()
                es_funcion = info & 0xF == 2
                encontrados[texto] = valor & ~1 if es_funcion else valor
    return encontrados


class CortexM4:
    def __init__(self, ruta, flash=512 * 1024, sram=128 * 1024, semilla=1):
        elf = leer_elf(ruta)
        self.simbolos = simbolos(elf)
        self.uc = Uc(UC_ARCH_ARM, UC_MODE_THUMB | UC_MODE_MCLASS)
        self.uc.ctl_set_cpu_model(a.UC_CPU_ARM_CORTEX_M4)
        imagen = bytearray(b'\xff' * flash)  # una flash borrada está a unos
        for fisica, datos in segmentos(elf):
            if not FLASH <= fisica <= FLASH + flash - len(datos):
                raise ErrorDelPrograma(f'el ejecutable pone {len(datos)} bytes en {fisica:#010x}, fuera de la flash')
            imagen[fisica - FLASH : fisica - FLASH + len(datos)] = datos
        for base in (0, FLASH):
            self.uc.mem_map(base, flash, UC_PROT_READ | UC_PROT_EXEC)
            self.uc.mem_write(base, bytes(imagen))
        self.uc.mem_map(SRAM, sram)
        # Al encender una placa, la SRAM trae ruido. Si el arranque no pone .bss a cero, aquí también se nota.
        self.uc.mem_write(SRAM, random.Random(semilla).randbytes(sram))
        self.uc.mem_map(PERIFERICOS, UN_MIB)
        self.uc.mem_map(PPB, UN_MIB)

        self.instrucciones = 0
        self.siguiente = None
        self.pendientes = set()
        self.activa = None
        self.cada = None  # instrucciones entre dos interrupciones de SysTick
        self.ultimo_tic = None
        self.tope = 0
        self.hasta = None
        self.parada = None
        self.al_ejecutar = []  # f(cpu, dirección, bytes), antes de ejecutar cada instrucción
        self.al_escribir = []  # f(cpu, dirección, bytes, valor)
        self.al_leer = []  # f(cpu, dirección, bytes), antes de leer: aquí un periférico puede cambiar un registro
        self.uc.hook_add(UC_HOOK_CODE, self._codigo)
        self.uc.hook_add(UC_HOOK_MEM_WRITE, self._escritura)
        self.uc.hook_add(UC_HOOK_MEM_READ, self._lectura)
        self.uc.hook_add(UC_HOOK_INTR, self._excepcion)

    # Registros y memoria

    def leer(self, registro):
        return self.uc.reg_read(registro)

    def poner(self, registro, valor):
        self.uc.reg_write(registro, valor & 0xFFFFFFFF)

    def palabra(self, direccion):
        return struct.unpack('<I', self.uc.mem_read(direccion, 4))[0]

    def poner_palabra(self, direccion, valor):
        self.uc.mem_write(direccion, struct.pack('<I', valor & 0xFFFFFFFF))

    @property
    def pc(self):
        return self.leer(a.UC_ARM_REG_PC)

    # Arrancar y avanzar

    def reiniciar(self):
        """Lo único que hace el procesador al encenderse: leer de la tabla de vectores su pila y por dónde empezar."""
        self.poner_palabra(VTOR, 0)
        self.poner(a.UC_ARM_REG_SP, self.palabra(0))
        self.poner(a.UC_ARM_REG_LR, 0xFFFFFFFF)
        self.siguiente = self.palabra(4)
        if not self.siguiente & 1:
            raise ErrorDelPrograma(f'el vector de reinicio vale {self.siguiente:#010x} y no lleva a uno el bit de Thumb')

    def andar(self, maximo=100_000, hasta=None):
        """Ejecuta «maximo» instrucciones, o hasta llegar a la dirección «hasta», que no ejecuta."""
        if self.siguiente is None:
            raise ErrorDelPrograma('hay que llamar a reiniciar() antes de andar()')
        self.tope = self.instrucciones + maximo
        self.hasta = None if hasta is None else hasta & ~1
        while self.instrucciones < self.tope and self.siguiente & ~1 != self.hasta:
            self._entrar_si_toca()
            self.parada = None
            try:
                self.uc.emu_start(self.siguiente | 1, 0xFFFFFFFE)
            except UcError as error:
                raise ErrorDelPrograma(f'{error} en la instrucción de {self.pc:#010x}') from None
            if self.parada == 'fin':
                break
        return self

    def pedir(self, irq):
        """Un periférico pide la interrupción «irq» del NVIC."""
        self.pendientes.add(PRIMERA_IRQ + irq)

    # Lo que avisa Unicorn

    def _parar(self, motivo, siguiente):
        self.siguiente, self.parada = siguiente, motivo
        self.uc.emu_stop()

    def _codigo(self, _uc, direccion, tamano, _datos):
        if self.instrucciones >= self.tope or direccion == self.hasta:
            self._parar('fin', direccion)
            return
        toca_tic = self.cada and self.instrucciones and self.instrucciones % self.cada == 0
        if toca_tic and self.ultimo_tic != self.instrucciones:
            self.ultimo_tic = self.instrucciones
            self.pendientes.add(SYSTICK)
        if self._la_que_toca() is not None:
            self._parar('excepcion', direccion)
            return
        self.instrucciones += 1
        for avisar in self.al_ejecutar:
            avisar(self, direccion, tamano)

    def _escritura(self, _uc, _acceso, direccion, tamano, valor, _datos):
        valor &= (1 << 8 * tamano) - 1
        for avisar in self.al_escribir:
            avisar(self, direccion, tamano, valor)
        if direccion == ICSR and valor & PENDSVSET:
            self.pendientes.add(PENDSV)
        if direccion == SYST_CSR:
            # Con ENABLE y TICKINT, una interrupción cada RVR + 1. Aquí, instrucciones; en una placa, ciclos.
            self.cada = self.palabra(SYST_RVR) + 1 if valor & 3 == 3 else None

    def _lectura(self, _uc, _acceso, direccion, tamano, _valor, _datos):
        for avisar in self.al_leer:
            avisar(self, direccion, tamano)

    def _excepcion(self, _uc, numero, _datos):
        if numero == QEMU_VUELTA:
            self._salir(self.pc | 0xF0000000)
        elif numero == QEMU_SVC:
            self.pendientes.add(SVCALL)
            self.siguiente = self.pc
        else:
            raise ErrorDelPrograma(f'excepción {numero} de QEMU en {self.pc:#010x}')
        self._parar('excepcion', self.siguiente)

    # Las excepciones: primero la de número más bajo y PendSV la última. Nunca una dentro de otra.

    def _la_que_toca(self):
        if self.activa is not None or not self.pendientes or self.leer(a.UC_ARM_REG_PRIMASK) & 1:
            return None
        return min(self.pendientes - {PENDSV}, default=PENDSV)

    def _entrar_si_toca(self):
        numero = self._la_que_toca()
        if numero is None:
            return
        self.pendientes.discard(numero)
        con_psp = self.leer(a.UC_ARM_REG_CONTROL) & 2
        sp = self.leer(a.UC_ARM_REG_SP)
        # El marco va alineado a ocho bytes. Si ha habido que saltar cuatro, lo dice el bit 9 de xPSR.
        marco = (sp - 32) & ~7
        xpsr = (self.leer(a.UC_ARM_REG_XPSR) & 0xF8000000) | 1 << 24 | (sp >> 2 & 1) << 9
        guardado = [self.leer(registro) for registro in APILADOS] + [self.siguiente & ~1, xpsr]
        self.uc.mem_write(marco, struct.pack('<8I', *guardado))
        self.poner(a.UC_ARM_REG_SP, marco)
        if con_psp:
            # Un manejador usa siempre la pila principal.
            self.poner(a.UC_ARM_REG_PSP, marco)
            self.poner(a.UC_ARM_REG_CONTROL, self.leer(a.UC_ARM_REG_CONTROL) & ~2)
        self.poner(a.UC_ARM_REG_LR, 0xFFFFFFFD if con_psp else 0xFFFFFFF9)
        self.activa = numero
        self.siguiente = self.palabra(self.palabra(VTOR) + 4 * numero)
        if not self.siguiente & 1:
            raise ErrorDelPrograma(f'la excepción {numero} no tiene manejador: su vector vale {self.siguiente:#010x}')

    def _salir(self, exc_return):
        self.activa = None
        if exc_return & 4:
            self.poner(a.UC_ARM_REG_CONTROL, self.leer(a.UC_ARM_REG_CONTROL) | 2)
            sp = self.leer(a.UC_ARM_REG_PSP)
        else:
            sp = self.leer(a.UC_ARM_REG_SP)
        *guardado, vuelta, xpsr = struct.unpack('<8I', self.uc.mem_read(sp, 32))
        for registro, valor in zip(APILADOS, guardado):
            self.poner(registro, valor)
        self.poner(a.UC_ARM_REG_XPSR_NZCVQ, xpsr)
        self.poner(a.UC_ARM_REG_SP, sp + 32 + (4 if xpsr & 1 << 9 else 0))
        self.siguiente = vuelta
