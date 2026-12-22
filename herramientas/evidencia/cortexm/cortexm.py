"""
Un Cortex-M4 mínimo para seguir un programa sin placa. Las instrucciones las ejecuta Unicorn, con el código de
QEMU; este archivo pone alrededor lo que hace falta para que un programa arranque y reciba interrupciones.

    from cortexm import CortexM4

    cpu = CortexM4('programa.elf')
    cpu.reiniciar()
    cpu.andar(hasta=cpu.simbolos['main'])       # hasta llegar a main
    cpu.palabra(cpu.simbolos['cuenta'])         # el valor de una variable global
    cpu.poner_palabra(0x40020010, 1 << 5)       # hacer de periférico: el programa lo leerá
    cpu.pedir(6)                                # un periférico pide la interrupción 6

Quién hace cada cosa, porque un capítulo que enseñe un resultado tiene que decirlo:

- Unicorn: cada instrucción Thumb-2, los registros, las banderas, MSP, PSP, PRIMASK, BASEPRI, FAULTMASK y la
  memoria con sus permisos.
- Este arnés: el reinicio, la flash repetida en la dirección 0 como en los STM32, la entrada y la salida de las
  excepciones con sus prioridades y unas dentro de otras, el NVIC, SysTick, svc, PendSV, wfi y wfe, los bloques
  IT, la marca de ldrex y los privilegios. Es un modelo escrito con la guía de Arm (DUI 0553A) delante. No
  demuestra cómo se porta un chip.

Lo que no hace nadie, y qué pasa si el programa lo usa:

- Se para con «ErrorDelPrograma», porque en el chip es un fallo: tocar memoria que no está o escribir en la
  flash, una instrucción que no existe, svc cuando no puede entrar, volver mal de una excepción, ldm, ldrd y
  compañía sin alinear, la coma flotante sin encender y los registros del sistema sin privilegios. El manejador
  de HardFault no se ejecuta nunca.
- Se para con «LimiteDelArnes», porque el chip sí sabe y esto no: una excepción cuando el programa ya ha usado la
  coma flotante, la MPU, el bit-banding, el sueño profundo, reiniciarse desde el programa y los registros del
  sistema que aquí no están, como el contador de ciclos.
- Sigue como si nada, y hay que saberlo. Que aquí funcione no quiere decir que en el chip también:
    - El tiempo. Se cuentan instrucciones, no ciclos, y SysTick cuenta una por instrucción. Dormido no pasa ninguna:
      si va a despertarlo SysTick, su cuenta se adelanta de golpe.
    - Una dirección de periférico que en el chip esté vacía o sin reloj se lee y se escribe como memoria.
    - Los periféricos y el DMA no hacen nada. Lo que hagan lo pone el guion.
    - dsb, dmb e isb no hacen falta nunca, tampoco donde el chip las exige.
    - Una instrucción larga, como ldm o udiv, no se interrumpe a la mitad.
    - Dos excepciones seguidas sacan el marco de la pila y lo vuelven a meter. El chip se lo ahorra.
"""

import random
import struct

from unicorn import (
    UC_ARCH_ARM,
    UC_ERR_INSN_INVALID,
    UC_HOOK_CODE,
    UC_HOOK_INTR,
    UC_HOOK_MEM_INVALID,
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
NVIC_ISER, NVIC_IPR, STIR = 0xE000E100, 0xE000E400, 0xE000EF00
CPUID, ICSR, VTOR, AIRCR = 0xE000ED00, 0xE000ED04, 0xE000ED08, 0xE000ED0C
SCR, CCR, SHPR, SHCSR = 0xE000ED10, 0xE000ED14, 0xE000ED18, 0xE000ED24
CFSR, HFSR, CPACR, FPCCR = 0xE000ED28, 0xE000ED2C, 0xE000ED88, 0xE000EF34
# Lo que valen al encender los registros que solo guardan un valor.
DE_FABRICA = {CPUID: 0x410FC240, VTOR: 0, AIRCR: 0xFA050000, SCR: 0, CCR: 0x200, SHCSR: 0} | {
    CFSR: 0, HFSR: 0, CPACR: 0, FPCCR: 0xC0000000
}  # fmt: skip

NMI, HARDFAULT, SVCALL, PENDSV, SYSTICK, PRIMERA_IRQ, IRQS = 2, 3, 11, 14, 15, 16, 240
# De los ocho bits de cada prioridad, un STM32 usa los cuatro de arriba. Los demás se leen a cero.
BITS_DE_PRIORIDAD = 0xF0

# r0 a r12, sp, lr y pc.
R = [getattr(a, f'UC_ARM_REG_R{i}') for i in range(13)] + [a.UC_ARM_REG_SP, a.UC_ARM_REG_LR, a.UC_ARM_REG_PC]
# Lo que apila el procesador al entrar en una excepción, además de la dirección de vuelta y de xPSR.
APILADOS = [R[0], R[1], R[2], R[3], R[12], R[14]]
# De xPSR, las banderas: N, Z, C, V y Q, y las cuatro GE.
BANDERAS = 0xF80F0000
A_MANEJADOR, A_PROGRAMA, A_PROGRAMA_CON_PSP = 0xFFFFFFF1, 0xFFFFFFF9, 0xFFFFFFFD

# Números de excepción con los que QEMU avisa a Unicorn.
QEMU_SVC, QEMU_VUELTA = 2, 8
DE_QEMU = {
    1: 'ejecuta una instrucción que no existe en un Cortex-M4',
    3: 'salta a una dirección en la que no hay código',
    7: 'llega a un bkpt sin que haya un depurador',
    17: 'usa un coprocesador que no está o que no ha encendido',
    18: 'salta a una dirección sin el bit de Thumb',
}

LOAD, SYMTAB, ARM = 1, 2, 40


class ErrorDelPrograma(RuntimeError):
    """El programa ha hecho algo que en el chip es un fallo, o se ha dormido para siempre."""


class LimiteDelArnes(RuntimeError):
    """El programa ha llegado a algo que el chip sabe hacer y este arnés no."""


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


def tamano_de(media):
    """Lo que ocupa una instrucción, por sus dos primeros bytes."""
    return 4 if media >> 11 in (0b11101, 0b11110, 0b11111) else 2


def se_cumple(condicion, banderas):
    """Si pasa la condición de una instrucción (eq, ne, cs…) con esas N, Z, C y V."""
    n, z, c, v = (bool(banderas >> bit & 1) for bit in (3, 2, 1, 0))
    caso = (z, c, n, v, c and not z, n == v, n == v and not z, True)[condicion >> 1]
    return caso if condicion >> 1 == 7 else caso != bool(condicion & 1)


def pone_banderas_en_un_it(media):
    """De las de 16 bits, dentro de un bloque IT solo tocan las banderas cmp, cmn y tst."""
    return media >> 11 == 0b00101 or media >> 6 in (0b0100001010, 0b0100001011, 0b0100001000) or media >> 8 == 0x45


class SysTick:
    """Cuenta hacia atrás una vez por instrucción. En una placa, una por ciclo."""

    def __init__(self):
        self.control = self.recarga = self.valor = 0
        self.ha_llegado = False  # COUNTFLAG

    def poner_control(self, valor):
        if valor & 1 and not self.control & 1:
            self.valor = 0  # al encenderlo, lo primero es cargar
        self.control = valor & 7

    def avanzar(self):
        """Una cuenta. Dice si hay que pedir la interrupción, que es al pasar de 1 a 0."""
        if not self.control & 1:
            return False
        antes, self.valor = self.valor, self.valor - 1 if self.valor else self.recarga
        if antes != 1:
            return False
        self.ha_llegado = True
        return bool(self.control & 2)

    def adelantar(self):
        """Lleva la cuenta hasta la siguiente interrupción, si va a haberla."""
        if self.control & 3 != 3 or not (self.valor or self.recarga):
            return False
        self.valor, self.ha_llegado = 0, True
        return True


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

        # f(cpu, dirección, bytes), antes de cada instrucción. Si es de un bloque IT y no le toca ejecutarse, avisa
        # igual, y «cpu.se_cumple» es False.
        self.al_ejecutar = []
        self.al_escribir = []  # f(cpu, dirección, bytes, valor)
        self.al_leer = []  # f(cpu, dirección, bytes), antes de leer: aquí un periférico puede cambiar un registro
        self.tope = 0
        self.hasta = None
        self.parada = None
        self.tocaba = None  # la dirección del último acceso que no se ha podido hacer
        self.decodificadas = {}  # las de la flash, que no cambian
        self._encender()
        self.uc.hook_add(UC_HOOK_CODE, self._codigo)
        self.uc.hook_add(UC_HOOK_MEM_WRITE, self._escritura)
        self.uc.hook_add(UC_HOOK_MEM_READ, self._lectura)
        self.uc.hook_add(UC_HOOK_MEM_INVALID, self._fuera)
        self.uc.hook_add(UC_HOOK_INTR, self._excepcion)

    def _encender(self):
        self.instrucciones = 0
        self.siguiente = None
        self.pendientes = set()  # números de excepción: la interrupción 0 es la 16
        self.permitidas = set()  # las que ha dejado pasar NVIC_ISER
        self.activas = []  # las que han entrado y no han vuelto, de la primera a la última
        self.prioridades = bytearray(PRIMERA_IRQ + IRQS)
        self.sistema = dict(DE_FABRICA)
        self.systick = SysTick()
        self.sin_privilegios = 0  # el bit nPRIV del programa mientras se ejecuta un manejador, que siempre los tiene
        self.it = 0  # ITSTATE: lo que queda del bloque IT
        self.sola = None  # en un bloque IT se ejecutan de una en una: False antes de la instrucción y True después
        self.se_cumple = True
        self.reserva = False  # la marca que deja ldrex y que busca strex
        self.evento = False  # la que deja sev y que busca wfe
        self.coma_flotante = False  # CONTROL.FPCA: el programa ha usado la FPU
        self.duerme = None  # 'wfi' o 'wfe'
        self.direccion = None  # la de la última instrucción

    # Registros y memoria

    @property
    def activa(self):
        """El número de la excepción que se está atendiendo, o None."""
        return self.activas[-1] if self.activas else None

    @property
    def pc(self):
        return self.leer(a.UC_ARM_REG_PC)

    def leer(self, registro):
        return self.uc.reg_read(registro)

    def poner(self, registro, valor):
        self.uc.reg_write(registro, valor & 0xFFFFFFFF)

    def palabra(self, direccion):
        if direccion >= PPB:
            return self._leer_sistema(direccion)
        return struct.unpack('<I', self.uc.mem_read(direccion, 4))[0]

    def poner_palabra(self, direccion, valor):
        """
        Cambia una palabra de memoria o un registro del sistema. Si es uno que el arnés no tiene, como el contador
        de ciclos, desde ahora vale eso: así un guion puede hacer de él. También puede hacer de un fallo, dejando el
        motivo en CFSR y poniendo HARDFAULT entre las pendientes.
        """
        if direccion in (CFSR, HFSR):
            self.sistema[direccion] = valor & 0xFFFFFFFF
        elif direccion >= PPB:
            self.sistema.setdefault(direccion, 0)
            self._escribir_sistema(direccion, 4, valor & 0xFFFFFFFF)
        else:
            self.uc.mem_write(direccion, struct.pack('<I', valor & 0xFFFFFFFF))

    # Arrancar y avanzar

    def reiniciar(self):
        """Lo que hace el procesador al encenderse: leer de la tabla de vectores su pila y por dónde empezar."""
        self._encender()
        self._devolver_privilegios()
        for registro in (a.UC_ARM_REG_PRIMASK, a.UC_ARM_REG_BASEPRI, a.UC_ARM_REG_FAULTMASK, a.UC_ARM_REG_CONTROL):
            self.poner(registro, 0)
        self.poner(a.UC_ARM_REG_SP, self.palabra(0))
        self.poner(a.UC_ARM_REG_LR, 0xFFFFFFFF)
        self.siguiente = self.palabra(4)
        if not self.siguiente & 1:
            raise ErrorDelPrograma(f'el vector de reinicio vale {self.siguiente:#010x}, sin el bit de Thumb a uno')

    def andar(self, maximo=100_000, hasta=None):
        """
        Ejecuta «maximo» instrucciones, o hasta llegar a la dirección «hasta», que no ejecuta. Si el programa se
        duerme y nada de lo que hay en marcha lo va a despertar, se queda ahí: hay que pedir una interrupción.
        """
        if self.siguiente is None:
            raise ErrorDelPrograma('hay que llamar a reiniciar() antes de andar()')
        self.tope = self.instrucciones + maximo
        self.hasta = None if hasta is None else hasta & ~1
        sin_remedio = self.duerme is not None or hasta is not None
        while self.instrucciones < self.tope and self.siguiente & ~1 != self.hasta:
            if self.duerme is not None and not self._despertar():
                if sin_remedio:
                    raise ErrorDelPrograma(
                        f'el programa duerme en el {self.duerme} de {self.direccion:#010x} y nadie lo va a despertar'
                    )
                break
            sin_remedio = hasta is not None  # ya ha despertado: si se vuelve a dormir, es otra vez
            self._entrar_si_toca()
            if self.it:
                self._paso_de_un_it()
            else:
                self._correr()
        return self

    def pedir(self, irq):
        """
        Un periférico pide la interrupción «irq» del NVIC. Si el programa no la ha permitido en NVIC_ISER, se queda
        pendiente, como en el chip.
        """
        if not 0 <= irq < IRQS:
            raise ValueError(f'las interrupciones del NVIC van de la 0 a la {IRQS - 1}, y no hay {irq}')
        self.pendientes.add(PRIMERA_IRQ + irq)

    def _correr(self):
        self.parada = None
        try:
            self.uc.emu_start(self.siguiente | 1, 0xFFFFFFFE)
        except UcError as error:
            instruccion = self.pc if self.direccion is None else self.direccion
            donde = f'en la instrucción de {instruccion:#010x}'
            if error.errno == UC_ERR_INSN_INVALID:
                raise ErrorDelPrograma(f'{DE_QEMU[1]}, o {DE_QEMU[18]}, {donde}') from None
            if self.tocaba is None:
                raise ErrorDelPrograma(f'{error} {donde}') from None
            # Las dos zonas en las que cada palabra es un bit de la SRAM o de un periférico.
            if self.tocaba >> 25 in (0x22000000 >> 25, 0x42000000 >> 25):
                raise LimiteDelArnes(f'no hay bit-banding, y se usa {self.tocaba:#010x} {donde}') from None
            raise ErrorDelPrograma(f'{error} al tocar {self.tocaba:#010x} {donde}') from None
        if self.parada is None:
            # Si no se dijera, la vuelta siguiente repetiría lo que ya se ha ejecutado.
            raise LimiteDelArnes(f'Unicorn se ha parado sin decir por qué en {self.pc:#010x}')

    def _paso_de_un_it(self):
        """
        Una instrucción de un bloque IT, sacada del bloque. Unicorn no sabe parar dentro de él ni avisa de las que no
        se cumplen, y el chip sí puede atender una interrupción entre dos de ellas.
        """
        direccion = self.siguiente & ~1
        (media,) = struct.unpack('<H', self.uc.mem_read(direccion, 2))
        condicion, self.it = self.it >> 4, self.it & 0xE0 | self.it << 1 & 0x1F if self.it & 7 else 0
        banderas = self.leer(a.UC_ARM_REG_XPSR)
        if not se_cumple(condicion, banderas >> 28):
            self._contar(direccion, tamano_de(media), False)
            self.siguiente = direccion + tamano_de(media)
            return
        self.sola = False
        try:
            self._correr()
        finally:
            self.sola = None
        if self.parada == 'sola' and tamano_de(media) == 2 and not pone_banderas_en_un_it(media):
            self.poner(a.UC_ARM_REG_XPSR_NZCVQG, banderas)

    # Lo que avisa Unicorn

    def _parar(self, motivo, siguiente):
        self.siguiente, self.parada = siguiente, motivo
        self.uc.emu_stop()

    def _contar(self, direccion, tamano, cumple=True):
        self.instrucciones += 1
        self.direccion, self.se_cumple = direccion, cumple
        if self.systick.avanzar():
            self.pendientes.add(SYSTICK)
        for avisar in self.al_ejecutar:
            avisar(self, direccion, tamano)

    def _codigo(self, _uc, direccion, tamano, _datos):
        if self.parada is not None:
            return
        if self.sola:
            self._parar('sola', direccion)
            return
        if self.sola is None:
            if self.instrucciones >= self.tope or direccion == self.hasta:
                self._parar('fin', direccion)
                return
            if self.pendientes and self._la_que_toca() is not None:
                self._parar('excepcion', direccion)
                return
        else:
            self.sola = True
        self._contar(direccion, tamano)
        if direccion not in self.decodificadas:
            hecha = self._decodificar(int.from_bytes(self.uc.mem_read(direccion, tamano), 'little'), tamano)
            if direccion < SRAM:
                self.decodificadas[direccion] = hecha
        else:
            hecha = self.decodificadas[direccion]
        if hecha is not None and hecha[0](*hecha[1:]):
            self._parar('hecha', direccion + tamano)

    def _fuera(self, _uc, _acceso, direccion, _tamano, _valor, _datos):
        self.tocaba = direccion
        return False

    def _excepcion(self, _uc, numero, _datos):
        if numero == QEMU_VUELTA:
            self._salir(self.pc | 0xF0000001)
        elif numero == QEMU_SVC:
            if self._grupo(self.prioridades[SVCALL]) >= self._nivel():
                raise ErrorDelPrograma(
                    f'svc en {self.direccion:#010x} no puede entrar, por lo que está cerrado o por la prioridad de la '
                    'excepción en curso: en el chip es un HardFault'
                )
            self.pendientes.add(SVCALL)
            self.siguiente = self.pc
        else:
            raise ErrorDelPrograma(f'{DE_QEMU.get(numero, f"excepción {numero} de QEMU")}, en {self.direccion:#010x}')
        self._parar('excepcion', self.siguiente)

    # Las instrucciones que no se pueden dejar a Unicorn. Cada una dice si ya está hecha.

    def _decodificar(self, bits, tamano):
        alta, baja = bits & 0xFFFF, bits >> 16
        if tamano == 2:
            if alta & 0xFFE8 == 0xB660:
                return self._cps, alta >> 4 & 1, alta & 3
            if alta >> 8 != 0xBF:
                return None
            return (self._it, alta & 0xFF) if alta & 0xF else self._pista(alta >> 4 & 0xF)
        if alta == 0xF3AF and baja & 0xFF00 == 0x8000:
            return self._pista(baja & 0xFF)
        if alta == 0xF3EF:
            return self._mrs, baja & 0xFF, R[baja >> 8 & 0xF]
        if alta & 0xFFF0 == 0xF380 and baja & 0xFF == 20:
            return self._msr_control, R[alta & 0xF]
        if alta == 0xF3BF and baja & 0xF0 == 0x20:
            return (self._clrex,)
        if alta & 0xFFF0 == 0xE850:
            return (self._ldrex,)
        if alta & 0xFFF0 == 0xE840:
            return self._strex, R[baja >> 8 & 0xF]
        if alta & 0xFFE0 == 0xE8C0 and baja & 0xF0 > 0x10:
            # ldrexb, ldrexh, strexb y strexh. En ese hueco, lda y stl son ya de ARMv8.
            if baja & 0xF0 not in (0x40, 0x50):
                return (self._no_existe,)
            return (self._ldrex,) if alta & 0x10 else (self._strex, R[baja & 0xF])
        if alta >> 8 in (0xEC, 0xED, 0xEE) and baja >> 8 & 0xE == 0xA:
            return (self._fpu,)
        return None

    def _pista(self, cual):
        # Las que no existen se ejecutan como un nop, también en el chip.
        return {0: None, 2: (self._wfe,), 3: (self._dormir, 'wfi'), 4: (self._sev,)}.get(cual, (lambda: True,))

    def _no_existe(self):
        raise ErrorDelPrograma(f'{DE_QEMU[1]}, en {self.direccion:#010x}')

    def _it(self, estado):
        self.it = estado
        return True

    def _dormir(self, como):
        self.duerme = como
        return True

    def _wfe(self):
        if self.evento:
            self.evento = False
        else:
            self.duerme = 'wfe'
        return True

    def _sev(self):
        self.evento = True
        return True

    def _ldrex(self):
        self.reserva = True
        return False

    def _clrex(self):
        self.reserva = False
        return False

    def _strex(self, resultado):
        if self.reserva:
            self.reserva = False
            return False
        self.poner(resultado, 1)
        return True

    def _fpu(self):
        permiso = self.sistema[CPACR] >> 20 & 0xF
        if permiso != 0xF and (permiso != 0x5 or self._le_faltan_privilegios()):
            raise ErrorDelPrograma(f'usa la coma flotante sin haberla encendido en CPACR, en {self.direccion:#010x}')
        self.coma_flotante = bool(self.sistema[FPCCR] >> 31)
        return False

    def _cps(self, cierra, cuales):
        # Unicorn decide si hay privilegios al traducir el bloque, y no se entera de que se los ha cambiado el arnés.
        if not self._le_faltan_privilegios():
            for bit, registro in ((2, a.UC_ARM_REG_PRIMASK), (1, a.UC_ARM_REG_FAULTMASK)):
                if cuales & bit:
                    self.poner(registro, cierra)
        return True

    def _mrs(self, cual, destino):
        if cual < 8 and self.activas:
            banderas = 0 if cual & 4 else self.leer(a.UC_ARM_REG_XPSR) & BANDERAS
            self.poner(destino, banderas | (self.activas[-1] if cual & 1 else 0))
        elif cual in (17, 18):
            self.poner(destino, self.leer(a.UC_ARM_REG_BASEPRI) & BITS_DE_PRIORIDAD)
        elif cual == 20:
            pila = 0 if self.activas else self.leer(a.UC_ARM_REG_CONTROL) & 2
            nivel = self.sin_privilegios if self.activas else self.leer(a.UC_ARM_REG_CONTROL) & 1
            self.poner(destino, self.coma_flotante << 2 | pila | nivel)
        else:
            return False
        return True

    def _msr_control(self, origen):
        if self._le_faltan_privilegios():
            return False
        valor = self.leer(origen)
        self.coma_flotante = bool(valor & 4)
        if not self.activas:
            return False
        # Un manejador usa siempre la pila principal y tiene siempre privilegios. Lo que cambia es para el programa.
        self.sin_privilegios = valor & 1
        return True

    # La memoria, y dentro de ella los registros del sistema

    def _le_faltan_privilegios(self):
        return not self.activas and bool(self.leer(a.UC_ARM_REG_CONTROL) & 1)

    def _devolver_privilegios(self):
        """Sin privilegios, Unicorn no deja cambiar CONTROL. En un manejador sí, así que por un momento está en uno."""
        if self.leer(a.UC_ARM_REG_CONTROL) & 1:
            self.poner(a.UC_ARM_REG_IPSR, NMI)
            self.poner(a.UC_ARM_REG_CONTROL, 0)
            self.poner(a.UC_ARM_REG_IPSR, 0)

    def _comprobar_acceso(self, direccion, tamano):
        if direccion & (min(tamano, 4) - 1):
            (media,) = struct.unpack('<H', self.uc.mem_read(self.direccion, 2))
            # ldr, str, ldrh y strh, y sus variantes. Las demás no saben partir el acceso en dos.
            if not (media >> 12 in (5, 6, 8, 9) if tamano_de(media) == 2 else media >> 8 in (0xF8, 0xF9)):
                raise ErrorDelPrograma(
                    f'la instrucción de {self.direccion:#010x} necesita una dirección múltiplo de cuatro, y usa '
                    f'{direccion:#010x}'
                )
        if direccion >= PPB and self._le_faltan_privilegios():
            raise ErrorDelPrograma(
                f'la instrucción de {self.direccion:#010x} toca {direccion:#010x}, un registro del sistema, sin tener '
                'privilegios'
            )

    def _escritura(self, _uc, _acceso, direccion, tamano, valor, _datos):
        valor &= (1 << 8 * tamano) - 1
        self._comprobar_acceso(direccion, tamano)
        for avisar in self.al_escribir:
            avisar(self, direccion, tamano, valor)
        if direccion >= PPB:
            self._escribir_sistema(direccion, tamano, valor)

    def _lectura(self, _uc, _acceso, direccion, tamano, _valor, _datos):
        self._comprobar_acceso(direccion, tamano)
        for avisar in self.al_leer:
            avisar(self, direccion, tamano)
        if direccion >= PPB:
            # Unicorn lee de la memoria, así que antes se deja allí lo que vale el registro.
            for palabra in range(direccion & ~3, direccion + tamano, 4):
                self.uc.mem_write(palabra, struct.pack('<I', self._leer_sistema(palabra)))
                if palabra == SYST_CSR:
                    self.systick.ha_llegado = False

    def _prioridad_en(self, direccion):
        """A qué excepción le pone la prioridad un byte de SHPR o de NVIC_IPR. None, si es otro registro."""
        if NVIC_IPR <= direccion < NVIC_IPR + IRQS:
            return PRIMERA_IRQ + direccion - NVIC_IPR
        return 4 + direccion - SHPR if SHPR <= direccion < SHPR + 12 else None

    def _leer_sistema(self, direccion):
        primera = self._prioridad_en(direccion)
        if primera is not None:
            return int.from_bytes(self.prioridades[primera : primera + 4], 'little')
        if NVIC_ISER <= direccion < NVIC_IPR and direccion & 0x7F < 0x20:
            banco = (direccion - NVIC_ISER) >> 7
            de_quien = (self.permitidas, self.permitidas, self.pendientes, self.pendientes, self.activas)[banco]
            desde = PRIMERA_IRQ + 8 * (direccion & 0x7F)
            return sum(1 << bit for bit in range(32) if desde + bit in de_quien)
        if direccion == SYST_CSR:
            return self.systick.ha_llegado << 16 | self.systick.control
        if direccion == SYST_RVR:
            return self.systick.recarga
        if direccion == SYST_CVR:
            return self.systick.valor
        if direccion == ICSR:
            urgente = self._la_mas_urgente()
            if urgente is not None and self._grupo(self._prioridad(urgente)) >= self._nivel(activas=(), primask=False):
                urgente = None
            return (
                (NMI in self.pendientes) << 31
                | (PENDSV in self.pendientes) << 28
                | (SYSTICK in self.pendientes) << 26
                | any(numero >= PRIMERA_IRQ for numero in self.pendientes) << 22
                | (urgente or 0) << 12
                | (len(self.activas) < 2) << 11
                | (self.activa or 0)
            )
        if direccion == SHCSR:
            en_curso = (SVCALL in self.activas) << 7 | (PENDSV in self.activas) << 10 | (SYSTICK in self.activas) << 11
            return self.sistema[SHCSR] | (SVCALL in self.pendientes) << 15 | en_curso
        if direccion not in self.sistema:
            raise LimiteDelArnes(self._no_tiene('lee', direccion))
        return self.sistema[direccion]

    def _escribir_sistema(self, direccion, tamano, valor):
        primera = self._prioridad_en(direccion)
        if primera is not None:
            for sitio, byte in enumerate(valor.to_bytes(tamano, 'little'), primera):
                self.prioridades[sitio] = byte & BITS_DE_PRIORIDAD
            return
        valor, direccion = valor << 8 * (direccion & 3), direccion & ~3
        if NVIC_ISER <= direccion < NVIC_IPR and direccion & 0x7F < 0x20:
            desde = PRIMERA_IRQ + 8 * (direccion & 0x7F)
            cuales = {desde + bit for bit in range(32) if valor >> bit & 1 and desde + bit < PRIMERA_IRQ + IRQS}
            # Los ceros no tocan nada: hay un registro para poner y otro para quitar.
            banco = (direccion - NVIC_ISER) >> 7
            if banco == 0:
                self.permitidas |= cuales
            elif banco == 1:
                self.permitidas -= cuales
            elif banco == 2:
                self.pendientes |= cuales
            elif banco == 3:
                self.pendientes -= cuales
        elif direccion == STIR:
            # Como en NVIC_ISPR, pedir una que no existe no hace nada.
            if valor & 0x1FF < IRQS:
                self.pedir(valor & 0x1FF)
        elif direccion == ICSR:
            for bit, numero in ((31, NMI), (28, PENDSV), (26, SYSTICK)):
                if valor >> bit & 1:
                    self.pendientes.add(numero)
            for bit, numero in ((27, PENDSV), (25, SYSTICK)):
                if valor >> bit & 1:
                    self.pendientes.discard(numero)
        elif direccion == SYST_CSR:
            self.systick.poner_control(valor)
        elif direccion == SYST_RVR:
            self.systick.recarga = valor & 0xFFFFFF
        elif direccion == SYST_CVR:
            self.systick.valor, self.systick.ha_llegado = 0, False
        elif direccion == VTOR:
            self.sistema[VTOR] = valor & 0x3FFFFF80
        elif direccion == AIRCR:
            if valor >> 16 != 0x05FA:
                return  # sin la clave, el chip no hace caso
            if valor & 4:
                raise LimiteDelArnes(f'el programa pide reiniciarse en {self.direccion:#010x}')
            self.sistema[AIRCR] = DE_FABRICA[AIRCR] | valor & 0x700
        elif direccion in (SCR, CCR):
            if valor != DE_FABRICA[direccion]:
                raise LimiteDelArnes(self._no_tiene('cambia', direccion))
        elif direccion == SHCSR:
            self.sistema[SHCSR] = valor & 0x70000
        elif direccion in (CFSR, HFSR):
            self.sistema[direccion] &= ~valor  # escribir un uno borra ese motivo
        elif direccion == CPUID:
            pass  # es de solo lectura
        elif direccion in self.sistema:
            self.sistema[direccion] = valor
        else:
            raise LimiteDelArnes(self._no_tiene('escribe en', direccion))

    def _no_tiene(self, que, direccion):
        nombres = (
            (0xE0000000, 0xE0001000, 'del ITM'),
            (0xE0001000, 0xE0002000, 'del DWT, que cuenta ciclos'),
            (SCR, CCR, 'del sueño profundo y de seguir durmiendo al volver'),
            (CCR, SHPR, 'de lo que se considera un fallo'),
            (0xE000ED90, 0xE000EDBC, 'de la MPU'),
            (0xE000EDF0, STIR, 'de la depuración'),
        )
        cual = next((nombre for desde, fin, nombre in nombres if desde <= direccion < fin), 'del sistema')
        donde = '' if self.direccion is None else f' en {self.direccion:#010x}'
        return (
            f'el programa {que} {direccion:#010x}{donde}, un registro {cual} que el arnés no sabe imitar. '
            'Si lo hace tu guion, dale antes un valor con poner_palabra()'
        )

    # Las excepciones

    def _prioridad(self, numero):
        """Cuanto más baja, más urgente. Las de la NMI y HardFault no se pueden cambiar."""
        return {NMI: -2, HARDFAULT: -1}.get(numero, self.prioridades[numero])

    def _grupo(self, prioridad):
        """Los bits de la prioridad que cuentan para interrumpir a otra. PRIGROUP dice cuáles son."""
        fuera = (self.sistema[AIRCR] >> 8 & 7) + 1
        return prioridad if prioridad < 0 else prioridad >> fuera << fuera

    def _nivel(self, activas=None, primask=True):
        """Una excepción entra ahora si su prioridad es más baja que esto."""
        en_curso = self.activas if activas is None else activas
        niveles = [256, *(self._grupo(self._prioridad(numero)) for numero in en_curso)]
        base = self.leer(a.UC_ARM_REG_BASEPRI) & BITS_DE_PRIORIDAD
        if base:
            niveles.append(self._grupo(base))
        if primask and self.leer(a.UC_ARM_REG_PRIMASK) & 1:
            niveles.append(0)
        if self.leer(a.UC_ARM_REG_FAULTMASK) & 1:
            niveles.append(-1)
        return min(niveles)

    def _la_mas_urgente(self):
        """De las pendientes con permiso, la de prioridad más baja. Si empatan, la de número más bajo."""
        con_permiso = [numero for numero in self.pendientes if numero < PRIMERA_IRQ or numero in self.permitidas]
        return min(con_permiso, key=lambda numero: (self._prioridad(numero), numero), default=None)

    def _la_que_toca(self, primask=True):
        numero = self._la_mas_urgente()
        if numero is None or self._grupo(self._prioridad(numero)) >= self._nivel(primask=primask):
            return None
        return numero

    def _despertar(self):
        """Lo despierta, si hay algo que pueda. Con SysTick en marcha, adelanta la cuenta hasta su interrupción."""
        # A wfi lo despierta también lo que PRIMASK no deja entrar.
        primask = self.duerme == 'wfe'
        if self._la_que_toca(primask) is None:
            if self._grupo(self.prioridades[SYSTICK]) >= self._nivel(primask=primask) or not self.systick.adelantar():
                return False
            self.pendientes.add(SYSTICK)
        self.duerme = None
        return True

    def _entrar_si_toca(self):
        numero = self._la_que_toca() if self.pendientes else None
        if numero is not None:
            self._entrar(numero)

    def _entrar(self, numero):
        if self.coma_flotante:
            raise LimiteDelArnes(
                f'la excepción {numero} llega cuando ya se ha usado la coma flotante. En el chip, el marco tendría 26 '
                'palabras en vez de 8, y el arnés no lo sabe hacer'
            )
        self.pendientes.discard(numero)
        control = 0 if self.activas else self.leer(a.UC_ARM_REG_CONTROL)
        sp = self.leer(a.UC_ARM_REG_SP)
        # El marco va alineado a ocho bytes. Si ha habido que saltar cuatro, lo dice el bit 9 de xPSR.
        marco = (sp - 32) & ~7
        xpsr = self.leer(a.UC_ARM_REG_XPSR) & BANDERAS | 1 << 24 | (sp >> 2 & 1) << 9 | (self.activa or 0)
        xpsr |= (self.it & 3) << 25 | (self.it & 0xFC) << 8
        guardado = [self.leer(registro) for registro in APILADOS] + [self.siguiente & ~1, xpsr]
        try:
            self.uc.mem_write(marco, struct.pack('<8I', *guardado))
        except UcError:
            raise ErrorDelPrograma(f'la excepción {numero} no puede guardar su marco en {marco:#010x}') from None
        self.poner(a.UC_ARM_REG_SP, marco)
        if self.activas:
            vuelta = A_MANEJADOR
        else:
            vuelta = A_PROGRAMA_CON_PSP if control & 2 else A_PROGRAMA
            self.sin_privilegios = control & 1
            self._devolver_privilegios()
            self.poner(a.UC_ARM_REG_CONTROL, 0)
        self.poner(a.UC_ARM_REG_LR, vuelta)
        self.activas.append(numero)
        self.it, self.reserva, self.evento = 0, False, True
        self.siguiente = self.palabra(self.sistema[VTOR] + 4 * numero)
        if not self.siguiente & 1:
            raise ErrorDelPrograma(f'la excepción {numero} no tiene manejador: su vector vale {self.siguiente:#010x}')

    def _salir(self, exc_return):
        if not self.activas:
            raise ErrorDelPrograma(
                f'la instrucción de {self.direccion:#010x} salta a {exc_return:#010x}, que es la vuelta de una '
                'excepción, y no se está atendiendo ninguna'
            )
        posibles = (A_MANEJADOR,) if len(self.activas) > 1 else (A_PROGRAMA, A_PROGRAMA_CON_PSP)
        if exc_return not in posibles:
            esperado = ' o '.join(f'{valor:#010x}' for valor in posibles)
            raise ErrorDelPrograma(f'la excepción {self.activa} vuelve con {exc_return:#010x} y aquí toca {esperado}')
        pila = a.UC_ARM_REG_PSP if exc_return == A_PROGRAMA_CON_PSP else a.UC_ARM_REG_MSP
        sp = self.leer(pila)
        try:
            *guardado, vuelta, xpsr = struct.unpack('<8I', self.uc.mem_read(sp, 32))
        except UcError:
            raise ErrorDelPrograma(f'la excepción {self.activa} no puede sacar su marco de {sp:#010x}') from None
        debajo = self.activas[-2] if len(self.activas) > 1 else 0
        if not xpsr >> 24 & 1 or bool(xpsr & 0x1FF) != bool(debajo):
            raise ErrorDelPrograma(
                f'la excepción {self.activa} saca de {sp + 28:#010x} un xPSR que no puede ser: {xpsr:#010x}'
            )
        if self.activas.pop() != NMI:
            self.poner(a.UC_ARM_REG_FAULTMASK, 0)
        for registro, valor in zip(APILADOS, guardado):
            self.poner(registro, valor)
        self.poner(a.UC_ARM_REG_XPSR_NZCVQG, xpsr & BANDERAS)
        self.poner(pila, sp + 32 + (4 if xpsr & 1 << 9 else 0))
        if not self.activas:
            self.poner(a.UC_ARM_REG_CONTROL, self.sin_privilegios | (2 if pila == a.UC_ARM_REG_PSP else 0))
        self.it = xpsr >> 25 & 3 | xpsr >> 8 & 0xFC
        self.reserva, self.evento, self.coma_flotante = False, True, False
        self.siguiente = vuelta
