# Sigue con gdb, instrucción a instrucción, lo que hace cada operación de un programa de contraste.
#
#   GUION=guion.txt RASTRO=rastro.txt gdb -q -batch -nx -x rastrear.py --args programa forma
#
# Entre marca_inicio(i) y marca_fin(i) cuenta, solo en el código que tiene información de depuración
# (el del patrón y las plantillas que instancia; el asignador y la biblioteca de C no la tienen):
#
# - saltos: cada dirección que el programa lee de la memoria y después usa para llegar a otro sitio,
#   como base de otra lectura o escritura o como destino de una llamada. Cada lectura cuenta una vez,
#   la primera vez que se sigue. Leer el puntero a la tabla virtual y luego leer la tabla son dos
#   saltos; volver a leer el mismo puntero de la memoria y seguirlo otra vez es otro salto.
# - indirectas: llamadas y saltos a una dirección que solo se conoce al ejecutar («call *», «jmp *»).
#
# Para saber de dónde viene cada dirección, el rastreador recuerda qué lectura trajo el valor de cada
# registro, y lo sigue cuando se copia de un registro a otro, cuando se le suma una constante o un índice
# y cuando se guarda en la pila y se recupera. Lo que se guarda en la pila no es una dirección nueva: al
# recuperarlo conserva la lectura que lo trajo. Solo es una dirección lo que vale como tal: en estos
# programas ningún entero llega a PRIMERA_DIRECCION, y el código, los datos y el montón están por encima.
#
# Pasar una dirección a memcpy o a memmove es seguirla: la copia lee o escribe allí. Dársela a operator
# delete no lo es: lo que haga el asignador con ella no es cosa del patrón.
#
# Escribe en RASTRO una línea por operación: «acceso <i> <saltos> <indirectas>», o «termina <i>» si el
# programa acabó en medio de ella.
import os
import re

import gdb

GENERALES = ['rax', 'rbx', 'rcx', 'rdx', 'rsi', 'rdi', 'rbp', 'rsp',
             'r8', 'r9', 'r10', 'r11', 'r12', 'r13', 'r14', 'r15']
VOLATILES = ['rax', 'rcx', 'rdx', 'rsi', 'rdi', 'r8', 'r9', 'r10', 'r11']
DE_32 = {'eax': 'rax', 'ebx': 'rbx', 'ecx': 'rcx', 'edx': 'rdx', 'esi': 'rsi', 'edi': 'rdi',
         'ebp': 'rbp', 'esp': 'rsp', 'r8d': 'r8', 'r9d': 'r9', 'r10d': 'r10', 'r11d': 'r11',
         'r12d': 'r12', 'r13d': 'r13', 'r14d': 'r14', 'r15d': 'r15'}
MEMORIA = re.compile(r'(?:%(?P<seg>[fg]s):)?(?P<disp>-?0x[0-9a-f]+|-?\d+)?\((?P<base>%\w+)?(?:,(?P<indice>%\w+)(?:,(?P<escala>\d))?)?\)')
# En un programa enlazado estáticamente, las únicas llamadas a un destino sin nombre son las que pasan por
# la tabla de enlace para elegir la mejor versión de memcpy o memmove en este procesador.
COPIA = re.compile(r'^(?:call|jmp)\s+0x[0-9a-f]+$')
ABSOLUTA = re.compile(r'^(?P<dir>0x[0-9a-f]+)$')
PRIMERA_DIRECCION = 0x400000
PILA = 0x7f0000000000
DETALLE = open(os.environ['DETALLE'], 'w', encoding='utf-8') if os.environ.get('DETALLE') else None

# Instrucciones que leen sus operandos sin escribir en ninguno.
SOLO_COMPARAN = ('test', 'cmp', 'bt', 'ucomis', 'comis', 'ptest')

# Cargas de 8 o 16 bytes en un registro vectorial: qué mitades del registro traen de la memoria.
MITADES = {'movq': (0,), 'movsd': (0,), 'movlps': (0,), 'movlpd': (0,), 'movhps': (1,), 'movhpd': (1,),
           'movdqa': (0, 1), 'movdqu': (0, 1), 'movups': (0, 1), 'movaps': (0, 1), 'movupd': (0, 1),
           'movapd': (0, 1)}


def entero(valor):
    return int(valor) & 0xffffffffffffffff


def leer_registros(marco):
    return {nombre: entero(marco.read_register(nombre)) for nombre in GENERALES}


def separar(asm):
    """Mnemónico, operandos y comentario de una línea de gdb."""
    comentario = ''
    if '#' in asm:
        asm, comentario = asm.split('#', 1)
    partes = asm.strip().split(None, 1)
    mnemonico = partes[0]
    while mnemonico in ('rep', 'repz', 'repnz', 'lock', 'notrack', 'bnd', 'data16', 'cs') and len(partes) > 1:
        partes = partes[1].split(None, 1)
        mnemonico = partes[0]
    operandos = partes[1] if len(partes) > 1 else ''
    return mnemonico, operandos, comentario.strip()


def dividir_operandos(texto):
    """Separa por comas que no estén dentro de paréntesis."""
    piezas, nivel, actual = [], 0, ''
    for letra in texto:
        if letra == '(':
            nivel += 1
        elif letra == ')':
            nivel -= 1
        if letra == ',' and nivel == 0:
            piezas.append(actual.strip())
            actual = ''
        else:
            actual += letra
    if actual.strip():
        piezas.append(actual.strip())
    return piezas


def registro_de_64(nombre):
    nombre = nombre.lstrip('%')
    return nombre if nombre in GENERALES else None


def registro_de(nombre):
    nombre = nombre.lstrip('%')
    if nombre in GENERALES:
        return nombre
    return DE_32.get(nombre)


class Acceso:
    """Un operando de memoria: dónde está y qué registro hace de base."""

    def __init__(self, texto, direccion, base, indice=None):
        self.texto = texto
        self.direccion = direccion
        self.base = base
        self.indice = indice

    def registros(self):
        return [registro for registro in (self.base, self.indice) if registro is not None]

    @property
    def en_pila(self):
        return self.direccion is not None and self.direccion >= PILA


def acceso_de(operando, regs, comentario):
    texto = operando.lstrip('*')
    m = MEMORIA.search(texto)
    if m is None:
        a = ABSOLUTA.match(texto)
        if a is not None and operando.startswith('*'):
            return Acceso(texto, int(a.group('dir'), 16), None)
        return None
    if m.group('seg') is not None:
        return None
    base = m.group('base')
    if base == '%rip':
        destino = re.search(r'0x[0-9a-f]+', comentario)
        return Acceso(texto, int(destino.group(0), 16) if destino else None, None)
    desplazamiento = int(m.group('disp'), 0) if m.group('disp') else 0
    direccion = desplazamiento
    nombre_base = registro_de(base) if base else None
    if nombre_base:
        direccion += regs[nombre_base]
    nombre_indice = registro_de(m.group('indice')) if m.group('indice') else None
    if nombre_indice:
        direccion += regs[nombre_indice] * int(m.group('escala') or '1')
    return Acceso(texto, direccion & 0xffffffffffffffff, nombre_base, nombre_indice)


SOLO_LECTURA = []


def leer_mapa(pid):
    """Las zonas de memoria del programa en las que no se puede escribir: código y constantes."""
    with open('/proc/%d/maps' % pid, encoding='utf-8') as mapa:
        for linea in mapa:
            rango, permisos = linea.split()[:2]
            if 'w' not in permisos:
                desde, hasta = (int(x, 16) for x in rango.split('-'))
                SOLO_LECTURA.append((desde, hasta))


def es_constante(acceso):
    """Una lectura sin registro base de una zona de solo lectura trae un valor que se sabe al compilar."""
    if acceso.registros() or acceso.direccion is None:
        return False
    return any(desde <= acceso.direccion < hasta for desde, hasta in SOLO_LECTURA)


def valor_en(direccion):
    return int.from_bytes(gdb.selected_inferior().read_memory(direccion, 8).tobytes(), 'little')


class Operacion:
    def __init__(self):
        self.saltos = 0
        self.indirectas = 0
        self.lecturas = 0
        self.seguidas = set()
        self.origen = {}  # registro -> lectura que trajo su valor
        self.vectores = {}  # (registro vectorial, mitad) -> lectura
        self.pila = {}  # dirección de la pila -> lectura del valor guardado allí
        self.termina = False

    def nueva_lectura(self):
        self.lecturas += 1
        return self.lecturas

    def seguir(self, lectura):
        if lectura is not None and lectura not in self.seguidas:
            self.seguidas.add(lectura)
            self.saltos += 1


def en_el_programa(pc):
    return gdb.find_pc_line(pc).symtab is not None


def paso(operacion, marco, arquitectura, pc):
    asm = arquitectura.disassemble(pc)[0]['asm']
    if DETALLE is not None:
        DETALLE.write('%x %s    [%d saltos, %d indirectas, origen %s]\n' % (
            pc, asm, operacion.saltos, operacion.indirectas, sorted(operacion.origen.items())))
    mnemonico, texto, comentario = separar(asm)
    operandos = dividir_operandos(texto)
    antes = leer_registros(marco)
    accesos = [a for a in (acceso_de(o, antes, comentario) for o in operandos) if a is not None]
    indirecta = mnemonico.startswith(('call', 'jmp')) and texto.startswith('*')

    # Seguir una dirección: usarla como base de un acceso a la memoria.
    if mnemonico != 'lea' and not mnemonico.startswith('nop'):
        for acceso in accesos:
            for registro_usado in acceso.registros():
                operacion.seguir(operacion.origen.get(registro_usado))
    if indirecta:
        operacion.indirectas += 1
        destino = texto.lstrip('*')
        if destino.startswith('%'):
            operacion.seguir(operacion.origen.get(registro_de_64(destino)))
        elif accesos and accesos[0].en_pila:
            operacion.seguir(operacion.pila.get(accesos[0].direccion))
        elif accesos and not es_constante(accesos[0]):
            # «call *0x18(%rdi)»: lee de la memoria la dirección de destino y salta allí.
            operacion.seguir(operacion.nueva_lectura())

    # De dónde vendrá el valor del registro de destino.
    destino = operandos[-1] if operandos else ''
    escribe = not mnemonico.startswith(SOLO_COMPARAN)
    registro = registro_de_64(destino) if escribe and destino.startswith('%') else None
    fuente = operandos[0] if len(operandos) == 2 else ''
    origen_nuevo = None
    vectorial = None
    if registro is not None and len(operandos) == 2:
        if mnemonico in ('mov', 'movq') and accesos and accesos[0].texto == fuente.lstrip('*'):
            acceso = accesos[0]
            if acceso.en_pila:
                origen_nuevo = operacion.pila.get(acceso.direccion)
            elif not es_constante(acceso):
                origen_nuevo = 'nueva'
        elif mnemonico in ('mov', 'movq') and fuente.startswith('%'):
            fuente_64 = registro_de_64(fuente)
            if fuente_64 is not None:
                origen_nuevo = operacion.origen.get(fuente_64)
            elif fuente.lstrip('%').startswith('xmm'):
                origen_nuevo = operacion.vectores.get((fuente.lstrip('%'), 0))
        elif mnemonico == 'lea' and accesos:
            for registro_usado in accesos[0].registros():
                origen_nuevo = origen_nuevo or operacion.origen.get(registro_usado)
        elif mnemonico in ('add', 'sub'):
            origen_nuevo = operacion.origen.get(registro)
            if origen_nuevo is None and fuente.startswith('%'):
                origen_nuevo = operacion.origen.get(registro_de_64(fuente))
            elif origen_nuevo is None and accesos and accesos[0].en_pila:
                origen_nuevo = operacion.pila.get(accesos[0].direccion)
            elif origen_nuevo is None and accesos and valor_en(accesos[0].direccion) >= PRIMERA_DIRECCION:
                origen_nuevo = 'nueva'
    elif mnemonico == 'pop' and registro is not None:
        origen_nuevo = operacion.pila.get(antes['rsp'])
    elif destino.lstrip('%').startswith('xmm') and len(operandos) == 2:
        vectorial = destino.lstrip('%')

    # Lo que se guarda en la pila conserva su origen.
    if len(operandos) == 2 and accesos and accesos[-1].texto == destino and accesos[-1].en_pila:
        acceso = accesos[-1]
        if fuente.startswith('%') and registro_de_64(fuente) is not None:
            operacion.pila[acceso.direccion] = operacion.origen.get(registro_de_64(fuente))
        elif fuente.lstrip('%').startswith('xmm'):
            for mitad in (0, 1):
                operacion.pila[acceso.direccion + 8 * mitad] = operacion.vectores.get((fuente.lstrip('%'), mitad))
        else:
            operacion.pila.pop(acceso.direccion, None)
    if mnemonico == 'push' and operandos:
        empujado = registro_de_64(operandos[0]) if operandos[0].startswith('%') else None
        operacion.pila[antes['rsp'] - 8] = operacion.origen.get(empujado) if empujado else None

    gdb.execute('stepi', to_string=True)
    if indirecta or mnemonico.startswith('call'):
        return

    marco = gdb.selected_frame()
    despues = leer_registros(marco)
    for nombre in GENERALES:
        if nombre == registro:
            continue
        if despues[nombre] != antes[nombre] and nombre != 'rsp':
            operacion.origen.pop(nombre, None)
    if registro is not None:
        if origen_nuevo == 'nueva' and despues[registro] >= PRIMERA_DIRECCION:
            operacion.origen[registro] = operacion.nueva_lectura()
        elif origen_nuevo not in (None, 'nueva') and despues[registro] >= PRIMERA_DIRECCION:
            operacion.origen[registro] = origen_nuevo
        else:
            operacion.origen.pop(registro, None)
    if vectorial is not None:
        mitades = MITADES.get(mnemonico)
        fuente_acceso = accesos[0] if accesos and accesos[0].texto == fuente.lstrip('*') else None
        for mitad in (0, 1):
            operacion.vectores.pop((vectorial, mitad), None)
        if mitades is not None and fuente_acceso is not None:
            for mitad in mitades:
                if fuente_acceso.en_pila:
                    lectura = operacion.pila.get(fuente_acceso.direccion + 8 * (mitad if len(mitades) == 2 else 0))
                elif es_constante(fuente_acceso):
                    lectura = None
                else:
                    lectura = operacion.nueva_lectura()
                operacion.vectores[(vectorial, mitad)] = lectura


def recorrer(operacion, fin):
    marco = gdb.selected_frame()
    arquitectura = marco.architecture()
    copia = False
    while True:
        marco = gdb.selected_frame()
        pc = entero(marco.pc())
        if pc == fin:
            return
        if not en_el_programa(pc):
            if copia:
                for registro in ('rdi', 'rsi'):
                    operacion.seguir(operacion.origen.get(registro))
            gdb.execute('finish', to_string=True)
            # Lo que no se sigue puede haber cambiado los registros volátiles.
            for nombre in VOLATILES:
                operacion.origen.pop(nombre, None)
            operacion.vectores.clear()
            continue
        copia = COPIA.search(arquitectura.disassemble(pc)[0]['asm'].strip()) is not None
        paso(operacion, marco, arquitectura, pc)


def rastrear_operacion(fin):
    operacion = Operacion()
    try:
        recorrer(operacion, fin)
    except gdb.error:
        # El programa ha terminado en medio de la operación: se cayó o cortó un aviso sin fin, y volcó
        # lo que tenía.
        operacion.termina = True
    return operacion


def principal():
    gdb.execute('set pagination off')
    gdb.execute('set confirm off')
    gdb.execute('set debuginfod enabled off')
    gdb.execute('set disable-randomization on')
    for senal in ('SIGSEGV', 'SIGBUS', 'SIGILL', 'SIGFPE'):
        gdb.execute('handle %s nostop noprint pass' % senal, to_string=True)
    gdb.Breakpoint('marca_inicio', internal=True)
    fin = entero(gdb.parse_and_eval('(long)&marca_fin'))
    argumentos = gdb.parameter('args') or ''
    gdb.execute('run %s < %s > /dev/null' % (argumentos, os.environ['GUION']), to_string=True)
    leer_mapa(gdb.selected_inferior().pid)
    salida = []
    while True:
        try:
            marco = gdb.selected_frame()
        except gdb.error:
            break
        if marco.name() != 'marca_inicio':
            break
        numero = entero(marco.read_register('rdi')) & 0xffffffff
        if DETALLE is not None:
            DETALLE.write('operacion %d\n' % numero)
        gdb.execute('finish', to_string=True)
        operacion = rastrear_operacion(fin)
        if operacion.termina:
            salida.append('termina %d' % numero)
            break
        salida.append('acceso %d %d %d' % (numero, operacion.saltos, operacion.indirectas))
        try:
            gdb.execute('continue', to_string=True)
        except gdb.error:
            break
    with open(os.environ['RASTRO'], 'w', encoding='utf-8') as archivo:
        archivo.write('\n'.join(salida) + '\n')


principal()
