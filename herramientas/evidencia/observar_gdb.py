"""
Sigue con GDB un programa de C, de C++ o de Rust y anota, en cada línea que va a ejecutar, lo que hay en su
memoria: los marcos de cada hilo, las variables globales, los bloques dinámicos y lo que ha escrito.

    ESTRATOS_OBSERVAR=configuracion.json gdb -q -batch -nx -x observar_gdb.py

Anota lo que ve, con direcciones de verdad. El formato es el de `src/domain/evidencia/observacion.ts`, que
después les pone nombre y las quita. La configuración es un JSON:

    lenguaje    «c», «cpp» o «rust»
    programa    lo que se ejecuta, con sus argumentos: «./lista 3»
    archivos    los del ejemplo: solo se para en su código
    funciones   si no está vacía, solo se para dentro de estas
    lineas      por archivo, primera y última línea en las que se para; si no hay ninguna, en todas
    instantes   cuántos se guardan como mucho
    segundos    cuánto puede durar la grabación
    registro    ruta de registro.so, que apunta lo que hacen malloc y free
    relleno     el byte con el que se llena la memoria sin inicializar, en hexadecimal, o null
    alineacion  el resto al que tiene que caer la pila, el que dio la primera pasada, o null
    vidas       en Rust, dónde se da valor a cada variable y dónde se mueve, según el compilador; si no, null
    objeto      en Rust, el objeto del programa sin la biblioteca, con el nombre de sus tipos; si no, null
    salida      archivo en el que el programa escribe
    resultado   archivo en el que queda la grabación

Cómo avanza. Hay un punto de parada en la primera línea de cada función del ejemplo, así que se ve también
la que llama una biblioteca: un comparador desde qsort, un constructor desde push_back, un manejador de
señal, un destructor al terminar main. Entre paradas se avanza con «next», que nunca entra en una biblioteca.
Un bucle escrito en una sola línea se para en cada vuelta.

Con varios hilos, solo se mueve uno cada vez y los turnos son de una línea. Un hilo que se queda esperando a
otro en un futex (un cerrojo, un join) pierde el turno hasta que cambie la palabra por la que espera. Así la
grabación sale igual cada vez.
"""

import functools
import json
import os
import re
import signal
import subprocess
import sys
import threading
import time

import gdb

with open(os.environ['ESTRATOS_OBSERVAR'], encoding='utf-8') as _archivo:
    CONFIGURACION = json.load(_archivo)

sys.path.insert(0, os.path.dirname(os.environ['ESTRATOS_OBSERVAR']))
import rust_en_gdb as rust

EN_RUST = CONFIGURACION['lenguaje'] == 'rust'
CARPETA = os.getcwd()
ARCHIVOS = {os.path.normpath(os.path.join(CARPETA, uno)): uno for uno in CONFIGURACION['archivos']}
FUNCIONES = set(CONFIGURACION['funciones'])
LINEAS = CONFIGURACION['lineas']
RELLENO = None if CONFIGURACION['relleno'] is None else bytes.fromhex(CONFIGURACION['relleno'])

# Cuánto se anota de un dato grande.
ELEMENTOS_DE_UN_ARRAY = 64
PARTES_DE_UNA_VARIABLE = 512
BYTES_DE_UN_DATO = 1024

# El sitio de un dato en su marco depende de dónde empiece la pila si pide más alineación de la corriente:
# un alignas(64), o lo que guarda el núcleo al entregar una señal.
ALINEACION = 128
# Hasta dónde se rellena la pila que aún no usa nadie, para un array de longitud variable.
BAJO_LA_PILA = 64 * 1024
LETRAS_DE_UN_TEXTO = 200

# Linux deja a cada proceso las direcciones por debajo de 2 elevado a 47.
FIN_DEL_PROGRAMA = 1 << 47

SECCIONES = ('.data', '.bss', '.rodata', '.data.rel.ro')
FUTEX = 202
SENALES_DE_FALLO = ('SIGSEGV', 'SIGBUS', 'SIGFPE', 'SIGILL', 'SIGABRT')
# Funciones que añade el compilador para preparar las variables globales: no las ha escrito nadie.
DEL_COMPILADOR = re.compile(r'^(_GLOBAL__|__static_initialization_and_destruction|__tcf_|~<lambda)')

STRUCT = gdb.TYPE_CODE_STRUCT
UNION = gdb.TYPE_CODE_UNION
ARRAY = gdb.TYPE_CODE_ARRAY
PUNTERO = gdb.TYPE_CODE_PTR
REFERENCIAS = (gdb.TYPE_CODE_REF, gdb.TYPE_CODE_RVALUE_REF)


# — El código del ejemplo —————————————————————————————————————————————————————————————


def archivo_de(sal):
    """El nombre que da el manifiesto al archivo de un lugar del código; None si no es del ejemplo."""
    return None if sal.symtab is None else ARCHIVOS.get(os.path.normpath(sal.symtab.fullname()))


def nombre_de(marco):
    funcion = marco.function()
    return funcion.name if funcion is not None else (marco.name() or '?')


def es_nuestro(marco):
    if archivo_de(marco.find_sal()) is None or DEL_COMPILADOR.match(nombre_de(marco)):
        return False
    return marco.function() is None or not es_derivada(marco.function())


def nombre_completo(simbolo):
    """De una lambda, GDB solo dice «operator()»: en qué función está lo dice el nombre que ve el enlazador."""
    if not simbolo.name.startswith('operator()') or not simbolo.linkage_name:
        return simbolo.name
    return subprocess.run(['c++filt', simbolo.linkage_name], capture_output=True, text=True, check=True).stdout.strip()


UN_BUCLE = re.compile(r'\b(for|while|do|loop|goto)\b')
TEXTOS = {}


def texto_de_linea(tabla, linea):
    ruta = os.path.normpath(tabla.fullname())
    if ruta not in TEXTOS:
        with open(ruta, encoding='utf-8', errors='replace') as fuente:
            TEXTOS[ruta] = fuente.read().split('\n')
    lineas = TEXTOS[ruta]
    return lineas[linea - 1] if linea is not None and 0 < linea <= len(lineas) else ''


def es_derivada(funcion):
    """Lo que escribe el compilador de Rust al ver «#[derive(PartialEq)]» está en esa línea."""
    return EN_RUST and 'derive(' in texto_de_linea(funcion.symtab, funcion.line)


class Funcion:
    def __init__(self, bloque, lineas):
        self.simbolo = bloque.function
        self.nombre = nombre_completo(bloque.function)
        self.bloque = bloque
        self.inicio = bloque.start
        # (dirección, línea) de cada sentencia, por direcciones.
        self.sentencias = sorted((fila.pc, fila.line) for fila in lineas if bloque.start <= fila.pc < bloque.end)
        self.lineas = {linea for _, linea in self.sentencias}
        # Donde acaba el prólogo: el marco ya está montado y no se ha ejecutado nada del cuerpo.
        self.cuerpo = next((pc for pc, _ in self.sentencias if pc > bloque.start), bloque.start)

    @functools.cached_property
    def reserva(self):
        """Los bytes de pila que se queda al empezar: los registros que guarda y lo que pide de una vez."""
        total = 0
        for instruccion in gdb.selected_inferior().architecture().disassemble(self.inicio, self.cuerpo - 1):
            pide = re.match(r'sub\s+\$0x([0-9a-f]+),%rsp', instruccion['asm'])
            total += 8 if instruccion['asm'].startswith('push') else int(pide.group(1), 16) if pide is not None else 0
        return total

    def linea_de(self, pc):
        return next((linea for inicio, linea in reversed(self.sentencias) if inicio <= pc), None)

    def vueltas(self):
        """
        Dónde empieza cada vuelta de los bucles escritos en una sola línea. Son los destinos de los saltos
        hacia atrás que no salen de ella. GDB junta esas sentencias en una y un «next» pasaría todas las
        vueltas. Los bucles que añade el compilador, como el que pone a cero un array, no cuentan.
        """
        inicios = set()
        codigo = gdb.selected_inferior().architecture().disassemble(self.bloque.start, self.bloque.end - 1)
        for instruccion in codigo:
            salto = re.match(r'j\w+\s+0x([0-9a-f]+)', instruccion['asm'])
            destino = int(salto.group(1), 16) if salto is not None else None
            if destino is None or not self.cuerpo <= destino <= instruccion['addr']:
                continue
            # El salto de un bucle de varias líneas también vuelve atrás, pero a otra línea.
            linea = self.linea_de(destino)
            if linea == self.linea_de(instruccion['addr']) and UN_BUCLE.search(texto_de_linea(self.simbolo.symtab, linea)):
                inicios.add(destino)
        return inicios


def funciones_del_ejemplo():
    """Todas las funciones con código en los archivos del ejemplo, también las de una plantilla."""
    funciones = {}
    for ruta in sorted(ARCHIVOS):
        with open(ruta, encoding='utf-8', errors='replace') as fuente:
            total = len(fuente.read().split('\n'))
        for numero in range(1, total + 1):
            try:
                lugares = gdb.decode_line(f'{ruta}:{numero}')[1] or []
            except gdb.error:
                continue
            for lugar in lugares:
                bloque = gdb.block_for_pc(lugar.pc) if archivo_de(lugar) is not None else None
                while bloque is not None and bloque.function is None:
                    bloque = bloque.superblock
                if bloque is None or bloque.start in funciones or DEL_COMPILADOR.match(bloque.function.name):
                    continue
                if es_derivada(bloque.function):
                    continue
                funciones[bloque.start] = Funcion(bloque, lugar.symtab.linetable())
    return funciones


def globales_del_ejemplo(funciones):
    """Variables que no están en la pila, con la función que las declara si son «static» de una."""
    encontradas = {}

    def mirar(bloque, funcion):
        for simbolo in bloque:
            if simbolo.name.endswith('::{vtable}'):
                continue  # la tabla de un «dyn» de Rust, que no ha escrito nadie
            if simbolo.is_variable and simbolo.symtab is not None and archivo_de_simbolo(simbolo) is not None:
                if simbolo.addr_class == gdb.SYMBOL_LOC_STATIC or (funcion is None and simbolo.addr_class == gdb.SYMBOL_LOC_COMPUTED):
                    encontradas.setdefault((simbolo.name, simbolo.line, simbolo.symtab.filename), (simbolo, funcion))

    def bajar(funcion, pcs):
        for pc in pcs:
            bloque = gdb.block_for_pc(pc)
            while bloque is not None and bloque.function is None:
                mirar(bloque, funcion.nombre)
                bloque = bloque.superblock

    for funcion in funciones.values():
        mirar(funcion.bloque, funcion.nombre)
        bajar(funcion, [pc for pc, _ in funcion.sentencias])
        mirar(funcion.bloque.static_block, None)
        mirar(funcion.bloque.global_block, None)
    return sorted(encontradas.values(), key=lambda par: (par[0].symtab.filename, par[0].line, par[0].name))


def archivo_de_simbolo(simbolo):
    return ARCHIVOS.get(os.path.normpath(simbolo.symtab.fullname()))


# — El proceso ————————————————————————————————————————————————————————————————————————


def vivo():
    return gdb.selected_inferior().pid != 0


def evaluar(expresion):
    """Lo que vale una expresión de C, sea cual sea el lenguaje del programa."""
    gdb.execute('set language c', to_string=True)
    try:
        return gdb.parse_and_eval(expresion)
    finally:
        gdb.execute('set language auto', to_string=True)


@functools.cache
def letra_de_c():
    # Si el programa es de Rust, GDB encuentra antes el `char` suyo, que mide cuatro bytes.
    return evaluar('(signed char)0' if EN_RUST else '(char)0').type


def leer(direccion, bytes_):
    return bytes(gdb.selected_inferior().read_memory(direccion, bytes_))


class Zonas:
    """Las direcciones que el programa tiene en cada momento, y todas las que ha tenido."""

    def __init__(self):
        self.ahora = []
        self.siempre = set()
        self.ejecutable = []
        self.monton = None

    def mirar(self):
        with open(f'/proc/{gdb.selected_inferior().pid}/maps', encoding='utf-8') as mapa:
            lineas = [linea.split(maxsplit=5) for linea in mapa]
        # La última página que da Linux, [vsyscall], es del núcleo y no de este proceso.
        lineas = [partes for partes in lineas if '[vsyscall]' not in partes[-1]]
        self.ahora = [tuple(int(extremo, 16) for extremo in partes[0].split('-')) for partes in lineas]
        self.siempre.update(self.ahora)
        for zona, partes in zip(self.ahora, lineas):
            if len(partes) > 5 and partes[5].strip() == '[heap]':
                self.monton = zona
        if not self.ejecutable:
            ruta = os.path.realpath(gdb.current_progspace().filename)
            self.ejecutable = [zona for zona, partes in zip(self.ahora, lineas) if len(partes) > 5 and partes[5].strip() == ruta]

    def contiene(self, direccion):
        return any(inicio <= direccion < fin for inicio, fin in self.ahora)

    def es_del_programa(self, direccion):
        """Si es código del propio ejecutable, y no de una biblioteca."""
        return any(inicio <= direccion < fin for inicio, fin in self.ejecutable)

    def juntas(self):
        unidas = []
        for inicio, fin in sorted(self.siempre):
            if unidas and inicio <= unidas[-1][1]:
                unidas[-1][1] = max(unidas[-1][1], fin)
            else:
                unidas.append([inicio, fin])
        return unidas


ZONAS = Zonas()


def secciones_del_ejecutable():
    encontradas = {}
    for linea in gdb.execute('info files', to_string=True).split('\n'):
        partes = re.match(r'\s*(0x[0-9a-f]+) - (0x[0-9a-f]+) is (\S+)$', linea)
        if partes is not None and partes.group(3) in SECCIONES:
            encontradas.setdefault(partes.group(3), (int(partes.group(1), 16), int(partes.group(2), 16)))
    return encontradas


# — Los datos —————————————————————————————————————————————————————————————————————————

# Tipos de la biblioteca de C cuyo interior no dice nada a quien lee: solo se cuenta cómo están.
OPACOS = re.compile(r'^(FILE|_IO_FILE|struct _IO_FILE|pthread_(mutex|cond|rwlock|barrier|attr|once|spinlock)_t|sem_t|DIR)$')
DE_BIBLIOTECA = re.compile(r'^(std::|__gnu_cxx::|core::|alloc::|hashbrown::)')
CADENA = re.compile(r'^std::(__cxx11::)?basic_string<char,')


def nombres_del_tipo(tipo):
    """El nombre del tipo y los de todos los typedef que hay hasta llegar a él."""
    nombres = []
    while tipo.code == gdb.TYPE_CODE_TYPEDEF:
        nombres.append(tipo.unqualified().name or '')
        tipo = tipo.target()
    nombres.append(tipo.unqualified().name or '')
    return nombres


def es_opaco(tipo):
    return any(OPACOS.match(nombre) for nombre in nombres_del_tipo(tipo))


def es_de_biblioteca(tipo):
    return DE_BIBLIOTECA.match(tipo.strip_typedefs().unqualified().name or '') is not None


def es_lambda(tipo):
    """Clang dice de una lambda en qué línea está. De la de GCC, GDB solo ve una clase sin nombre."""
    limpio = tipo.strip_typedefs().unqualified()
    if limpio.code != STRUCT or CONFIGURACION['lenguaje'] != 'cpp':
        return False
    if limpio.name is not None:
        return '(lambda at ' in limpio.name
    return all((campo.name or '').startswith('__') for campo in limpio.fields())


# Alias que la biblioteca se guarda para ella: «std::_Hashtable<…>::__node_base_ptr». Nadie los escribe.
ALIAS_RESERVADO = re.compile(r'^(std|__gnu_cxx)::.*>::_\w+$')


def sin_reservados(tipo):
    if tipo.code == gdb.TYPE_CODE_TYPEDEF and ALIAS_RESERVADO.match(tipo.name or ''):
        return sin_reservados(tipo.target())
    if tipo.code == PUNTERO or (tipo.code == ARRAY and tipo.sizeof > 0):
        dentro = sin_reservados(tipo.target())
        # Rehacer un tipo le quita su «const», así que solo se rehace si hay algo que cambiar.
        if str(dentro) != str(tipo.target()):
            return dentro.pointer() if tipo.code == PUNTERO else dentro.array(*tipo.range())
    return tipo


def escribir_tipo(tipo):
    return 'lambda' if es_lambda(tipo) else str(sin_reservados(tipo))


def sin_alias(tipo):
    limpio = tipo.strip_typedefs()
    return sin_alias(limpio.target()).pointer() if limpio.code == PUNTERO else limpio


def es_letra(tipo):
    return tipo.sizeof == 1 and (tipo.strip_typedefs().unqualified().name or '') == ('signed char' if EN_RUST else 'char')


def sitio_de(valor):
    """Dónde está un dato. De una referencia, dónde está ella y no aquello a lo que se refiere."""
    try:
        direccion = valor.address
        if direccion is not None and valor.type.strip_typedefs().code in REFERENCIAS:
            direccion = direccion.address
        return None if direccion is None else int(direccion)
    except gdb.error:
        return None


def simbolo_en(direccion):
    """El nombre de lo que el enlazador puso en una dirección: «vtable for Perro», «printf»."""
    descripcion = gdb.execute(f'info symbol {direccion:#x}', to_string=True)
    encontrado = re.match(r'(.+?)(?: \+ \d+)? in section ', descripcion)
    return encontrado.group(1) if encontrado is not None else None


def campos_de(valor, tipo, escrito=True):
    """
    Los campos de una estructura, como (nombre, valor, campo). Lo que hereda y lo que hay en una unión sin
    nombre se cuentan como suyos. En los tipos de la biblioteca, una capa que solo envuelve otra se quita.
    Si nadie ha escrito todavía en ella («escrito»), qué campos tiene no puede depender de lo que valgan.
    """
    campos = []
    vistos = set()

    def anadir(nombre, contenido, campo, clase):
        if nombre in vistos:
            nombre = f'{clase}::{nombre}'
        vistos.add(nombre)
        campos.append((nombre, contenido, campo))

    for campo in tipo.fields():
        if not hasattr(campo, 'bitpos'):
            continue
        contenido = valor[campo]
        limpio = campo.type.strip_typedefs()
        if campo.is_base_class or (not campo.name and limpio.code in (STRUCT, UNION)):
            for nombre, suyo, suyo_campo in campos_de(contenido, limpio, escrito):
                anadir(nombre, suyo, suyo_campo, campo.type.name or 'base')
        elif campo.name:
            # GCC llama «__v» a lo que una lambda captura de «v».
            anadir(campo.name.removeprefix('__') if es_lambda(tipo) else campo.name, contenido, campo, tipo.name)
    if VARIANTE.match(tipo.name or ''):
        campos = la_alternativa(campos, escrito)
    if es_de_biblioteca(tipo):
        campos = [quitar_envoltorios(*campo, escrito) for campo in campos]
        campos = [campo for campo in campos if not esta_vacio(campo[1].type)]
    return campos


VARIANTE = re.compile(r'^std::__detail::__variant::_Variant_storage<')


def la_alternativa(campos, escrito):
    """De un std::variant, el valor que guarda ahora. Los demás comparten sus bytes y no dicen nada."""
    union, indice = (next(campo for campo in campos if campo[0] == nombre) for nombre in ('_M_u', '_M_index'))
    cual = int(indice[1])
    valor = union[1]
    try:
        for _ in range(cual if escrito else 0):
            valor = valor['_M_rest']
        return [('_M_u', valor['_M_first'], None), indice] if escrito else [indice]
    except gdb.error:
        # Se ha quedado sin valor, o ese índice no lo ha escrito nadie.
        return [indice]


def esta_vacio(tipo):
    """Una clase sin datos. En la biblioteca, también la que solo guarda otras así, como la de una comparación."""
    limpio = tipo.strip_typedefs()
    if limpio.code != STRUCT:
        return False
    de_biblioteca = es_de_biblioteca(limpio)
    return all((campo.is_base_class or de_biblioteca) and esta_vacio(campo.type) for campo in limpio.fields() if hasattr(campo, 'bitpos'))


# Sitio reservado para un objeto que se construye después: los nodos de std::map o lo que crea make_shared.
HUECO = re.compile(r'^__gnu_cxx::__aligned_(buffer|membuf)<')


def quitar_envoltorios(nombre, valor, campo, escrito=True):
    limpio = valor.type.strip_typedefs()
    if HUECO.match(limpio.name or ''):
        return nombre, valor.address.cast(limpio.template_argument(0).pointer()).dereference(), campo
    if limpio.code == STRUCT and not es_opaco(valor.type) and (es_de_biblioteca(limpio) or limpio.name is None):
        dentro = campos_de(valor, limpio, escrito)
        if len(dentro) == 1:
            return dentro[0]
    return nombre, valor, campo


NODO = re.compile(r'^std::(__cxx11::)?(__detail::)?_(Rb_tree|List|Hash|Fwd_list)_node<')
BASE_DE_NODO = re.compile(r'^std::(__detail::)?_(Rb_tree|List|Hash|Fwd_list)_node_base$')
NODOS = {}


def nodo_de(tipo):
    """
    El tipo de los nodos de un std::map, un std::list o un unordered_map. Los punteros que los enlazan son de
    una clase base sin el valor; el tipo entero lo lleva escrito el asignador del contenedor.
    """
    nombre = tipo.name or ''
    if tipo.code != STRUCT or not es_de_biblioteca(tipo):
        return None
    if nombre not in NODOS:
        NODOS[nombre] = tipo if NODO.match(nombre) else None
        if nombre.startswith('std::allocator<'):
            asignado = tipo.template_argument(0).strip_typedefs()
            NODOS[nombre] = asignado if NODO.match(asignado.name or '') else None
        elif NODOS[nombre] is None:
            dentro = (nodo_de(campo.type.strip_typedefs()) for campo in tipo.fields() if hasattr(campo, 'bitpos'))
            NODOS[nombre] = next((nodo for nodo in dentro if nodo is not None), None)
    return NODOS[nombre]


def es_flexible(tipo):
    """El array sin tamaño con el que puede acabar una estructura de C."""
    return tipo.code == ARRAY and tipo.sizeof == 0 and tipo.target().sizeof > 0


class Anotador:
    """Convierte valores de GDB en datos, y recuerda los punteros con tipo que ha visto por el camino."""

    def __init__(self, marcas, dinamica=None):
        self.marcas = marcas
        self.dinamica = dinamica
        self.punteros = []
        self.quedan = 0
        self.nodo = None
        self.hasta = None
        # En Rust, cuántos elementos hay puestos a partir de una dirección: los de un Vec o las letras de un String.
        self.largos = {}
        # En Rust, por bloque: lo que se ha sacado de una `Box`, y cuántos elementos se han entregado ya de un Vec.
        self.movidos = {}
        self.entregados = {}
        self.prestamos = None

    def variable(self, nombre, valor, estado='vivo', hasta=None, escrito=None, movidas=(), puestos=None, prestamos=None):
        """
        «hasta» es donde acaba el bloque del dato: hasta ahí llega un array sin tamaño. En Rust, «movidas» son las
        partes que ya no valen; «puestos», cuántos elementos tienen valor; y «prestamos», de qué bloque era lo que hay
        en cada dirección cuando se prestó.
        """
        self.prestamos = prestamos
        self.quedan = PARTES_DE_UNA_VARIABLE
        self.nodo = None
        self.hasta = hasta
        if EN_RUST:
            return self.dato_de_rust(nombre, valor, estado, escrito, movidas, puestos)
        return self.dato(nombre, valor, estado)

    def dato(self, nombre, valor, estado, dentro_de_la_biblioteca=False):
        if EN_RUST:
            return self.dato_de_rust(nombre, valor, estado)
        tipo = valor.type
        limpio = tipo.strip_typedefs()
        direccion = sitio_de(valor)
        dato = {
            'nombre': nombre,
            # «std::string::pointer» no dice nada; «char *», sí.
            'tipo': escribir_tipo(sin_alias(tipo) if dentro_de_la_biblioteca and not es_opaco(tipo) else tipo),
            'direccion': direccion,
            'bytes': limpio.sizeof if limpio.code not in REFERENCIAS else 8,
            'valor': '',
            'contenido': None,
            'partes': [],
            'puntero': None,
            'texto': limpio.code == ARRAY and es_letra(limpio.target()),
            'estado': estado,
        }
        if es_flexible(limpio) and self.hasta is not None and direccion is not None:
            elemento = limpio.target()
            cuantos = (self.hasta - direccion) // elemento.sizeof
            if cuantos > 0:
                entero = elemento.array(cuantos - 1)
                interior = self.dato(nombre, gdb.Value(direccion).cast(entero.pointer()).dereference(), estado)
                return {**interior, 'tipo': dato['tipo']}
        if direccion is not None:
            dato['estado'] = self.marcas.estado(direccion, limpio, estado)
        if es_opaco(tipo):
            dato['valor'] = self.como_esta(tipo, valor)
            return dato
        if direccion is not None and not esta_vacio(limpio):
            self.copiar(dato, direccion)
        if limpio.code == STRUCT and es_de_biblioteca(limpio):
            _, dentro, _ = quitar_envoltorios(nombre, valor, None, estado != 'sin-inicializar')
            if dentro.type.strip_typedefs().sizeof == limpio.sizeof and dentro.type.strip_typedefs().code != STRUCT:
                interior = self.dato(nombre, dentro, estado)
                return {**interior, 'tipo': dato['tipo'], 'estado': dato['estado']}
        if limpio.code == PUNTERO:
            self.apuntar(dato, int(valor), limpio.target())
        elif limpio.code in REFERENCIAS:
            self.apuntar(dato, int(valor.address), limpio.target())
        elif limpio.code in (STRUCT, UNION):
            de_fuera, self.nodo = self.nodo, nodo_de(limpio) or self.nodo
            self.estructura(dato, valor, limpio, dato['estado'])
            self.nodo = de_fuera
        elif limpio.code == ARRAY and not dato['texto']:
            self.array(dato, valor, limpio, dato['estado'])
        elif not dato['texto']:
            self.suelto(dato, valor, limpio)
        return dato

    def recordar_lo_que_queda(self, valor):
        queda = rust.lo_que_queda(valor)
        if queda is not None:
            bloque, desde, hasta = queda
            self.entregados[bloque] = desde
            self.largos[bloque] = max(hasta, self.largos.get(bloque, 0))

    def dato_de_rust(self, nombre, valor, estado, escrito=None, movidas=(), puestos=None):
        escrito = escrito or rust.nombre_de_tipo(valor.type)
        entero = valor
        valor, vista = rust.mirar(valor, letra_de_c(), leer)
        tipo = valor.type.strip_typedefs()
        if tipo.code == ARRAY and es_letra(tipo.target()):
            escrito = f'[u8; {tipo.sizeof}]'  # se lee como texto, pero son bytes: un `char` de Rust ocupa cuatro
        direccion = sitio_de(valor)
        dato = {
            'nombre': nombre,
            'tipo': escrito,
            'direccion': direccion,
            'bytes': tipo.sizeof,
            'valor': '()' if tipo.sizeof == 0 and vista is None else '',
            'contenido': None,
            'partes': [],
            'puntero': None,
            'texto': tipo.code == ARRAY and es_letra(tipo.target()),
            'estado': estado,
        }
        if () in movidas:
            # Los bytes siguen ahí, pero el programa ya no puede usarlos: ni se leen ni se siguen sus punteros.
            return {**dato, 'estado': 'movido', 'valor': '', 'texto': False}
        es_dueno = tipo.code == PUNTERO and rust.DUENO_ESCRITO.match(escrito)
        bufer = vista.bufer if vista is not None else int(valor) if es_dueno else None
        acabado = self.dinamica is not None and (self.dinamica.ya_no_esta(bufer) or self.se_ha_devuelto(escrito, valor, vista))
        if estado == 'vivo' and acabado:
            return {**dato, 'estado': 'terminado', 'valor': '', 'texto': False}
        if estado == 'vivo':
            self.recordar_lo_que_queda(entero)
        if direccion is not None:
            self.copiar(dato, direccion)
        dentro_de = lambda paso: {una[1:] for una in movidas if una[0] == paso}
        if vista is not None:
            if estado != 'sin-inicializar':
                dato['valor'] = vista.texto
            if not vista.partes:
                # Lo que no tiene partes, como un None, deja bytes sin escribir, y no se sabe cuáles.
                dato['contenido'] = None
            if vista.largo is not None:
                self.largos[vista.largo[0]] = max(vista.largo[1], self.largos.get(vista.largo[0], 0))
            for parte in vista.partes:
                if self.quedan > 0:
                    self.quedan -= 1
                    suyas = dentro_de(parte.cual)
                    dato['partes'].append(self.dato_de_rust(parte.nombre, parte.valor, estado, parte.tipo, suyas))
            if vista.tabla is not None:
                tabla, de = vista.tabla
                parte = self.tabla_virtual('vtable', tabla, estado)
                parte['puntero']['funcion'] = de
                dato['partes'].append(parte)
        elif tipo.code == PUNTERO:
            if dentro_de('dentro'):
                self.movidos[int(valor)] = dentro_de('dentro')
            self.apuntar(dato, int(valor), tipo.target())
        elif tipo.code == ARRAY:
            _, ultimo = tipo.range()
            for indice in range(0 if dato['texto'] else min(ultimo + 1, ELEMENTOS_DE_UN_ARRAY)):
                if self.quedan > 0:
                    self.quedan -= 1
                    suyo = estado if puestos is None or indice < puestos else 'sin-inicializar'
                    dato['partes'].append(self.dato_de_rust(f'[{indice}]', valor[indice], suyo, None, dentro_de(indice)))
        elif tipo.sizeof > 0:
            dato['valor'] = rust.escribir(valor, tipo) or ''
            if dato['valor'] == '':
                self.suelto(dato, valor, tipo)
        return dato

    def se_ha_devuelto(self, escrito, valor, vista):
        """
        Una referencia a un bloque que se ha liberado sigue teniendo su dirección, pero el compilador no deja volver a
        usarla. En esa dirección puede haber ya otra cosa, así que hay que acordarse de qué bloque era.
        """
        if self.prestamos is None or not escrito.startswith('&'):
            return False
        if vista is None:
            direccion = int(valor) if valor.type.strip_typedefs().code == PUNTERO else None
        elif vista.largo is not None:
            direccion = vista.largo[0] if vista.largo[1] > 0 else None
        else:
            direccion = int(vista.partes[0].valor) if vista.tabla is not None else None
        if direccion is None:
            return False
        bloque = self.prestamos.setdefault(direccion, self.dinamica.bloque_en(direccion))
        return bloque is not None and bloque.estado == 'liberado'

    def copiar(self, dato, direccion):
        if 0 < dato['bytes'] <= BYTES_DE_UN_DATO:
            try:
                dato['contenido'] = leer(direccion, dato['bytes']).hex()
            except gdb.MemoryError:
                pass

    def como_esta(self, tipo, valor):
        """De un cerrojo se cuenta si está tomado y por quién. De lo demás, nada."""
        if 'pthread_mutex_t' not in nombres_del_tipo(tipo):
            return ''
        if int(valor['__data']['__lock']) == 0:
            return 'libre'
        dueno = int(valor['__data']['__owner'])
        for hilo in gdb.selected_inferior().threads():
            if hilo.ptid[1] == dueno:
                return f'lo tiene {nombre_del_hilo(hilo)}'
        return 'tomado'

    def suelto(self, dato, valor, tipo):
        if tipo.code == gdb.TYPE_CODE_INT and tipo.sizeof == 1 and not es_letra(tipo):
            # Un uint8_t es un número pequeño, no una letra.
            dato['valor'] = str(int(valor))
        else:
            dato['valor'] = texto_de(valor)
        if tipo.code == gdb.TYPE_CODE_INT and tipo.sizeof == 8:
            numero = int(valor)
            if ZONAS.contiene(numero):
                dato['puntero'] = {'a': numero, 'bytes': 0, 'funcion': None, 'dentro': True}

    def apuntar(self, dato, direccion, apuntado):
        if direccion >= FIN_DEL_PROGRAMA:
            # Ningún programa tiene memoria ahí. Suele ser un -1, como el MAP_FAILED de mmap.
            dato['valor'] = f'{direccion:#x}'
            return
        destino = apuntado.strip_typedefs()
        funcion = None
        if direccion != 0 and destino.code == gdb.TYPE_CODE_FUNC:
            bloque = gdb.block_for_pc(direccion)
            en_bloque = bloque.function.name if bloque is not None and bloque.function is not None else None
            funcion = en_bloque or simbolo_en(direccion)
            if EN_RUST and funcion is not None:
                funcion = rust.nombre_de_funcion(funcion)
        con_tamano = destino.code not in (gdb.TYPE_CODE_VOID, gdb.TYPE_CODE_FUNC)
        dato['puntero'] = {
            'a': direccion,
            'bytes': destino.sizeof if con_tamano else 0,
            'funcion': funcion,
            'dentro': ZONAS.contiene(direccion),
        }
        if con_tamano and direccion != 0 and dato['estado'] != 'sin-inicializar':
            de_nodo = self.nodo is not None and BASE_DE_NODO.match(destino.name or '')
            self.punteros.append((direccion, self.nodo if de_nodo else apuntado))

    def estructura(self, dato, valor, tipo, estado):
        escrito = estado != 'sin-inicializar'
        es_cadena = CADENA.match(tipo.name or '') is not None
        texto = texto_de_cadena(valor, tipo) if es_cadena and escrito else None
        campos = campos_de(valor, tipo, escrito)
        if es_cadena:
            campos = de_cadena(campos, escrito)
        for nombre, contenido, campo in campos:
            if self.quedan <= 0:
                break
            self.quedan -= 1
            if campo is not None and campo.artificial:
                dato['partes'].append(self.tabla_virtual(nombre, contenido, estado))
            elif campo is not None and campo.bitsize:
                dato['partes'].append(self.campo_de_bits(nombre, contenido, campo, dato, estado))
            else:
                dato['partes'].append(self.dato(nombre, contenido, estado_heredado(estado), es_de_biblioteca(tipo)))
        if texto is not None:
            dato['valor'] = texto

    def tabla_virtual(self, nombre, valor, estado):
        """El puntero oculto de una clase con funciones virtuales, que dice de qué tipo es el objeto."""
        direccion = sitio_de(valor)
        tabla = int(valor)
        parte = {
            'nombre': nombre,
            'tipo': '*const vtable' if EN_RUST else 'vtable *',
            'direccion': direccion,
            'bytes': valor.type.sizeof,
            'valor': '',
            'contenido': None,
            'partes': [],
            'puntero': {'a': tabla, 'bytes': 0, 'funcion': simbolo_en(tabla) if tabla != 0 else None, 'dentro': ZONAS.contiene(tabla)},
            'texto': False,
            'estado': estado,
        }
        if direccion is not None:
            self.copiar(parte, direccion)
        return parte

    def campo_de_bits(self, nombre, valor, campo, padre, estado):
        primero = campo.bitpos
        return {
            'nombre': nombre,
            'tipo': f'{campo.type} : {campo.bitsize}',
            'direccion': None if padre['direccion'] is None else padre['direccion'] + primero // 8,
            'bytes': (primero % 8 + campo.bitsize + 7) // 8,
            'valor': texto_de(valor),
            'contenido': None,
            'partes': [],
            'puntero': None,
            'texto': False,
            'estado': estado,
        }

    def array(self, dato, valor, tipo, estado):
        primero, ultimo = tipo.range()
        for indice in range(primero, min(ultimo, primero + ELEMENTOS_DE_UN_ARRAY - 1) + 1):
            if self.quedan <= 0:
                break
            self.quedan -= 1
            dato['partes'].append(self.dato(f'[{indice}]', valor[indice], estado_heredado(estado)))


def sin_sitio(dato):
    return {**dato, 'direccion': None, 'partes': [sin_sitio(parte) for parte in dato['partes']]}


def estado_heredado(estado):
    # Que un objeto se haya movido no dice nada de sus enteros: se han copiado y siguen ahí.
    return 'vivo' if estado == 'movido' else estado


def texto_de(valor):
    return valor.format_string(max_elements=LETRAS_DE_UN_TEXTO, repeat_threshold=0)


def de_cadena(campos, escrito):
    """De la unión de std::string, solo el miembro en uso: el búfer de dentro o la capacidad del de fuera."""
    por_nombre = {nombre: valor for nombre, valor, _ in campos}
    if not {'_M_p', '_M_local_buf', '_M_allocated_capacity'} <= set(por_nombre):
        return campos
    dentro = escrito and int(por_nombre['_M_p']) == int(por_nombre['_M_local_buf'].address)
    sobra = '_M_allocated_capacity' if dentro else '_M_local_buf'
    return [campo for campo in campos if campo[0] != sobra]


def texto_de_cadena(valor, tipo):
    campos = {nombre: contenido for nombre, contenido, _ in campos_de(valor, tipo)}
    if '_M_p' not in campos or '_M_string_length' not in campos:
        return None
    largo = int(campos['_M_string_length'])
    if largo > LETRAS_DE_UN_TEXTO:
        return ''
    try:
        return json.dumps(leer(int(campos['_M_p']), largo).decode('utf-8', 'replace') if largo else '', ensure_ascii=False)
    except gdb.MemoryError:
        return ''


# — La memoria dinámica ————————————————————————————————————————————————————————————————


class Bloque:
    def __init__(self, direccion, bytes_, lo_pide_el_programa):
        self.numero = None
        self.direccion = direccion
        self.bytes = bytes_
        self.estado = 'reservado'
        self.lo_pide_el_programa = lo_pide_el_programa
        # Lo que hay dentro: el tipo de cada elemento, cuántos y desde qué byte.
        self.tipo = None
        self.cuantos = 0
        self.desfase = 0
        # En Rust, cuántos de los elementos están puestos, según el último Vec o String que lo ha tenido, y cuántos ha
        # entregado ya el `for` que lo recorre.
        self.puestos = None
        self.entregados = 0

    def tomar_tipo(self, tipo, desfase):
        self.tipo, self.desfase = tipo, desfase
        self.cuantos, sobra = divmod(self.bytes - desfase, tipo.sizeof)
        limpio = tipo.strip_typedefs()
        if limpio.code == STRUCT:
            campos = limpio.fields()
            if sobra or NODO.match(limpio.name or '') or (campos and es_flexible(campos[-1].type.strip_typedefs())):
                self.cuantos = 1

    def contar(self, anotador):
        """Lo que dice de él quien lo tiene ahora. Si no lo tiene nadie a la vista, sigue como estaba."""
        if self.direccion in anotador.entregados:
            self.entregados = anotador.entregados[self.direccion]
        elif self.direccion in anotador.largos:
            self.entregados = 0
        self.puestos = anotador.largos.get(self.direccion, self.puestos)

    def lo_movido(self, anotador):
        """Qué partes ya no valen, porque se han sacado de la `Box` o porque un `for` las ha entregado."""
        suyas = {()} if self.es_uno() and self.entregados > 0 else {(cual,) for cual in range(self.entregados)}
        return frozenset(anotador.movidos.get(self.direccion, ())) | suyas

    def es_uno(self):
        """Si dentro hay una sola cosa. Un texto de Rust de una letra es un texto."""
        return self.cuantos == 1 and not (EN_RUST and es_letra(self.tipo))

    def valor(self):
        tipo = self.tipo if self.es_uno() else self.tipo.array(self.cuantos - 1)
        return gdb.Value(self.direccion + self.desfase).cast(tipo.pointer()).dereference()


def tipo_verdadero(direccion, apuntado):
    """Si la clase tiene funciones virtuales, el objeto puede ser de una derivada: lo dice su tabla."""
    if apuntado.strip_typedefs().code != STRUCT:
        return apuntado
    try:
        objeto = gdb.Value(direccion).cast(apuntado.pointer()).dereference()
        verdadero = objeto.dynamic_type
        return verdadero if int(objeto.address.cast(verdadero.pointer())) == direccion else apuntado
    except gdb.error:
        return apuntado


class Dinamica:
    """
    Los bloques que hay. Se enseñan los que pide el código del programa y los que pide una biblioteca por
    él, como el de strdup, en cuanto uno de sus punteros los señala. El búfer de printf no lo señala nadie.
    """

    def __init__(self, marcas):
        self.marcas = marcas
        self.vivos = {}
        self.liberados = set()
        self.ensenados = []
        self.leidos = 0
        self.apuntes = None
        self.cuantos = None

    def ponerse_al_dia(self):
        if self.apuntes is None:
            self.apuntes = int(evaluar('(unsigned long)&estratos_apuntes'))
            self.cuantos = int(evaluar('(unsigned long)&estratos_cuantos'))
            self.caben = int(evaluar('sizeof(estratos_apuntes) / 32'))
        hay = int.from_bytes(leer(self.cuantos, 4), 'little')
        if hay > self.caben:
            raise RuntimeError(f'el programa pide y libera memoria más de {self.caben} veces; observa solo una parte')
        if hay == self.leidos:
            return
        crudo = leer(self.apuntes + 32 * self.leidos, 32 * (hay - self.leidos))
        self.leidos = hay
        for cual in range(0, len(crudo), 32):
            pedido, bytes_, quien, liberado = (int.from_bytes(crudo[cual + n : cual + n + 8], 'little') for n in (0, 8, 16, 24))
            if liberado in self.vivos:
                self.vivos.pop(liberado).estado = 'liberado'
                self.liberados.add(liberado)
            if pedido != 0:
                # La biblioteca de Rust va dentro del ejecutable, así que no se distingue quién pide.
                bloque = Bloque(pedido, bytes_, not EN_RUST and ZONAS.es_del_programa(quien))
                self.vivos[pedido] = bloque
                self.marcas.olvidar(pedido, bytes_)
                if bloque.lo_pide_el_programa:
                    self.ensenar(bloque)

    def bloque_en(self, direccion):
        return next((uno for uno in self.vivos.values() if uno.direccion <= direccion < uno.direccion + uno.bytes), None)

    def ya_no_esta(self, direccion):
        """Si ahí hubo un bloque y se ha liberado."""
        return direccion in self.liberados and direccion not in self.vivos

    def ensenar(self, bloque):
        if bloque.numero is None:
            bloque.numero = len(self.ensenados) + 1
            self.ensenados.append(bloque)

    def contenidos(self, anotador):
        """
        Lo que hay en cada bloque, con el tipo de los punteros que apuntan a su principio. El tipo se
        recuerda: un bloque al que ya no apunta nadie sigue guardando lo mismo.
        """
        if EN_RUST:
            return self.contenidos_de_rust(anotador)
        contenidos = {}
        pendientes = [bloque for bloque in self.vivos.values() if bloque.tipo is not None]
        seguidos = 0
        while pendientes or seguidos < len(anotador.punteros):
            while pendientes:
                bloque = pendientes.pop()
                contenido = anotador.variable('', bloque.valor(), hasta=bloque.direccion + bloque.bytes)
                contenidos[bloque.direccion] = contenido
            nuevos, seguidos = anotador.punteros[seguidos:], len(anotador.punteros)
            for direccion, apuntado in nuevos:
                bloque = self.dar_tipo(direccion, apuntado)
                if bloque is not None:
                    pendientes.append(bloque)
        return contenidos

    def contenidos_de_rust(self, anotador):
        """
        Lo mismo, pero mirando cada bloque después de quien es su dueño, que es quien dice cuántos elementos hay
        puestos y cuáles se han movido. Los que ya no tienen dueño a la vista, al final.
        """
        contenidos = {}
        vistos = {}
        seguidos = 0
        while True:
            nuevos, seguidos = anotador.punteros[seguidos:], len(anotador.punteros)
            for direccion, apuntado in nuevos:
                self.dar_tipo(direccion, apuntado)
            a_la_vista = {direccion for direccion, _ in anotador.punteros}
            con_tipo = [bloque for bloque in self.vivos.values() if bloque.tipo is not None]
            for bloque in con_tipo:
                bloque.contar(anotador)
            como = lambda bloque: (bloque.tipo, bloque.puestos, bloque.lo_movido(anotador))
            faltan = [bloque for bloque in con_tipo if vistos.get(bloque.direccion) != como(bloque)]
            bloque = next((uno for uno in faltan if uno.direccion in a_la_vista), next(iter(faltan), None))
            if bloque is None:
                return contenidos
            vistos[bloque.direccion] = como(bloque)
            vacio = bloque.es_uno() and bloque.puestos == 0
            contenido = anotador.variable(
                '',
                bloque.valor(),
                'sin-inicializar' if vacio else 'vivo',
                movidas=bloque.lo_movido(anotador),
                puestos=bloque.puestos,
            )
            if bloque.puestos is not None:
                contenido = solo_los_puestos(contenido, bloque.puestos)
            contenidos[bloque.direccion] = contenido

    def dar_tipo(self, direccion, apuntado):
        """El bloque que empieza ahí, si este puntero dice de él más de lo que se sabía."""
        bloque = self.vivos.get(direccion)
        desfase = 0
        if bloque is None and direccion - 8 in self.vivos and self.es_array_con_cuenta(direccion, apuntado):
            bloque, desfase = self.vivos[direccion - 8], 8
        if bloque is None or es_opaco(apuntado):
            return None
        self.ensenar(bloque)
        tipo = tipo_verdadero(direccion, apuntado)
        if tipo.sizeof == 0 or tipo.sizeof > bloque.bytes or (bloque.tipo is not None and tipo.sizeof <= bloque.tipo.sizeof):
            return None
        bloque.tomar_tipo(tipo, desfase)
        return bloque

    def es_array_con_cuenta(self, direccion, apuntado):
        """new T[n] guarda n delante de los elementos si T tiene destructor."""
        bloque = self.vivos[direccion - 8]
        tamano = apuntado.strip_typedefs().sizeof
        if tamano == 0 or bloque.bytes < 8 + tamano:
            return False
        return int.from_bytes(leer(bloque.direccion, 8), 'little') * tamano == bloque.bytes - 8

    def anotar(self, contenidos):
        return [
            {
                'numero': bloque.numero,
                'direccion': bloque.direccion,
                'bytes': bloque.bytes,
                'estado': bloque.estado,
                'contenido': contenidos.get(bloque.direccion) if bloque.estado == 'reservado' else None,
            }
            for bloque in self.ensenados
        ]


# — La vida de los objetos de C++ ————————————————————————————————————————————————————————

# De la biblioteca estándar solo se siguen los tipos que gestionan algo: mover un iterador no dice nada.
CON_RECURSOS = re.compile(
    r'^std::(__cxx11::)?(basic_string|vector|unique_ptr|shared_ptr|weak_ptr|map|set|multimap|multiset|list|forward_list|'
    r'deque|unordered_\w+|optional|variant|function|move_only_function|thread|jthread|future|promise|packaged_task|unique_lock)<?'
)


def solo_los_puestos(contenido, puestos):
    """De lo que cabe en un Vec o en un String, solo vale lo que dice su longitud: lo demás no es de nadie."""
    if contenido['texto']:
        crudo = contenido['contenido']
        if RELLENO is None or crudo is None:
            return contenido
        return {**contenido, 'contenido': (crudo[: 2 * puestos] + RELLENO.hex() * (len(crudo) // 2 - puestos))}
    partes = [
        parte if cual < puestos else {**parte, 'estado': 'sin-inicializar', 'partes': [], 'puntero': None}
        for cual, parte in enumerate(contenido['partes'])
    ]
    if contenido['partes'] and contenido['partes'][0]['nombre'] == '[0]':
        return {**contenido, 'partes': partes}
    return contenido if puestos > 0 else {**contenido, 'estado': 'sin-inicializar', 'partes': [], 'puntero': None}


def partir_metodo(firma):
    """«Caja<int>::Caja(Caja<int>&&)» → («Caja<int>», «Caja», «Caja<int>&&»). None si no es un método."""
    texto = firma.replace('(anonymous namespace)', '{anonymous}')
    nivel = 0
    ultimo = argumentos = None
    cual = 0
    while cual < len(texto):
        letra = texto[cual]
        if texto.startswith('operator', cual):
            argumentos = texto.find('(', cual)
            break
        if letra in '<':
            nivel += 1
        elif letra in '>':
            nivel -= 1
        elif letra == '(' and nivel == 0:
            argumentos = cual
            break
        elif nivel == 0 and texto.startswith('::', cual):
            ultimo = cual
        cual += 1
    if ultimo is None or argumentos is None or argumentos < 0:
        return None
    volver = lambda trozo: trozo.replace('{anonymous}', '(anonymous namespace)')
    fin = texto.rfind(')')
    return volver(texto[:ultimo]), volver(texto[ultimo + 2 : argumentos]), volver(texto[argumentos + 1 : fin])


def sin_plantilla(clase):
    """«std::vector<int>» → «vector»."""
    return re.sub(r'<.*$', '', clase).split('::')[-1]


def compacto(tipo):
    return tipo.replace(' ', '').replace('std::__cxx11::', 'std::')


class Marcas:
    """Qué objetos se han movido y cuáles se han destruido, por su dirección y su clase."""

    def __init__(self):
        self.marcas = {}
        self.pendientes = []

    def estado(self, direccion, tipo, estado):
        if tipo.code != STRUCT or not self.marcas:
            return estado
        return self.marcas.get((direccion, compacto(tipo.unqualified().name or '')), estado)

    def olvidar(self, direccion, bytes_):
        """Ahí empieza a vivir otra cosa."""
        for clave in [clave for clave in self.marcas if direccion <= clave[0] < direccion + bytes_]:
            del self.marcas[clave]

    def al_entrar(self, clase, hecho):
        def entrar(cfa, marco):
            este, otro = int(marco.read_register('rdi')), int(marco.read_register('rsi'))
            if hecho in ('construye', 'mueve', 'asigna', 'mueve-asignando'):
                self.marcas.pop((este, clase), None)
            if hecho in ('mueve', 'mueve-asignando') and este != otro:
                self.pendientes.append((cfa, marco.name(), (otro, clase), 'movido'))
            elif hecho == 'destruye':
                self.pendientes.append((cfa, marco.name(), (este, clase), 'terminado'))

        return entrar

    def ponerse_al_dia(self, activos):
        """Un objeto está movido o destruido cuando la función que lo hace ya ha vuelto."""
        siguen = []
        for pendiente in self.pendientes:
            cfa, nombre, clave, estado = pendiente
            if (cfa, nombre) in activos:
                siguen.append(pendiente)
            else:
                self.marcas[clave] = estado
        self.pendientes = siguen


def metodos_que_marcan(base):
    """(dirección, clase, qué hace) de los constructores, destructores y asignaciones que importan."""
    ejecutable = gdb.current_progspace().filename
    listado = subprocess.run(['nm', ejecutable], capture_output=True, text=True, check=True).stdout
    simbolos = {}
    for linea in listado.split('\n'):
        partes = linea.split()
        if len(partes) < 2 or not partes[-1].startswith('_Z'):
            continue
        simbolos[partes[-1].split('@')[0]] = int(partes[0], 16) if len(partes) == 3 else None
    nombres = list(simbolos)
    if not nombres:
        return []
    legibles = subprocess.run(['c++filt'], input='\n'.join(nombres), capture_output=True, text=True, check=True).stdout.split('\n')
    metodos = {}
    for nombre, legible in zip(nombres, legibles):
        partes = partir_metodo(legible)
        if partes is None:
            continue
        clase, metodo, argumentos = partes
        if DE_BIBLIOTECA.match(clase) and not CON_RECURSOS.match(clase):
            continue
        por_movimiento = compacto(argumentos) == compacto(clase) + '&&'
        if metodo == sin_plantilla(clase):
            hecho = 'mueve' if por_movimiento else 'construye'
        elif metodo == '~' + sin_plantilla(clase):
            hecho = 'destruye'
        elif metodo == 'operator=':
            hecho = 'mueve-asignando' if por_movimiento else 'asigna'
        else:
            continue
        direccion = simbolos[nombre]
        try:
            sitio = base + direccion if direccion is not None else int(gdb.parse_and_eval(f"(unsigned long)&'{nombre}'"))
        except gdb.error:
            continue
        metodos.setdefault(sitio, (sitio, compacto(clase), hecho))
    return list(metodos.values())


# — Los marcos ————————————————————————————————————————————————————————————————————————


def cfa_de(marco):
    """Lo que valía rsp justo antes de la llamada: no cambia mientras el marco existe."""
    anterior = marco.older()
    return 0 if anterior is None else int(anterior.read_register('rsp'))


def registros_guardados(marco):
    """Dónde ha guardado la llamada los registros que tiene que reponer al volver. «rip» es la dirección de vuelta."""
    marco.select()
    descripcion = gdb.execute('info frame', to_string=True)
    guardados = descripcion.split('Saved registers:')[-1]
    return [
        {'registro': registro, 'direccion': int(direccion, 16)}
        for registro, direccion in re.findall(r'(\w+) at (0x[0-9a-f]+)', guardados)
    ]


def llenar_pila(marco, bytes_):
    """Rellena lo que hay justo debajo de la pila, que todavía no usa nadie."""
    pila = int(marco.read_register('rsp'))
    inicio = max(pila - bytes_, next((inicio for inicio, fin in ZONAS.ahora if inicio <= pila < fin), pila))
    if inicio < pila:
        gdb.selected_inferior().write_memory(inicio, RELLENO * (pila - inicio))


class Activacion:
    """Una llamada en curso."""

    def __init__(self):
        self.numero = None
        # Las variables a la vista, y si ya ha llegado a la línea que las declara.
        self.vistas = {}
        self.guardados = None
        self.espera_su_vuelta = False
        # En Rust: las variables a las que se ha dado valor, cada una con las partes que ya se han movido.
        self.partes_movidas = {}
        # De cada variable, los bloques en los que está lo que tiene prestado.
        self.prestamos = {}
        # Los últimos traspasos a los que ha llegado: (primera instrucción, dónde acaban, cuáles).
        self.en_curso = None
        self.linea = None

    def traspasar(self, traspaso):
        clave, parte = (traspaso['variable'], traspaso['declarada']), tuple(traspaso['parte'])
        movidas = self.partes_movidas.setdefault(clave, set())
        if traspaso['hace'] == 'mueve':
            movidas.add(parte)
        else:
            self.partes_movidas[clave] = {una for una in movidas if una[: len(parte)] != parte}
            self.prestamos.pop(clave, None)

    def llegar(self, inicio, fin, traspasos):
        """Va a ejecutar la primera instrucción de unos traspasos: los de antes han acabado."""
        for traspaso in self.en_curso[2] if self.en_curso is not None else ():
            self.traspasar(traspaso)
        self.en_curso = inicio, fin, traspasos

    def poner_al_dia(self, pc, en_una_llamada):
        """
        Cuenta lo que ya ha ocurrido al estar en una instrucción que aún no se ha ejecutado o, si está en una llamada,
        justo detrás de ella: los argumentos se han entregado y lo que devuelva todavía no está en ningún sitio.
        """
        if self.en_curso is None or (pc == self.en_curso[0] and not en_una_llamada):
            return
        inicio, fin, traspasos = self.en_curso
        sin_acabar = inicio <= (pc - 1 if en_una_llamada else pc) < fin
        while traspasos and not (sin_acabar and traspasos[0]['hace'] == 'asigna'):
            self.traspasar(traspasos[0])
            traspasos = traspasos[1:]
        self.en_curso = (inicio, fin, traspasos) if traspasos else None


class Vidas:
    """Cuándo tiene valor cada variable de Rust, según el compilador."""

    def __init__(self, vidas):
        self.traspasos = vidas['traspasos']
        # Los que no dan ninguna instrucción, porque lo que se mueve no ocupa nada: se cuentan al pasar por su línea.
        self.sin_codigo = {}
        self.sin_valor = {(una['archivo'], una['variable'], una['declarada']) for una in vidas['sinValor']}
        # (función, variable, línea en la que se declara). Un cierre ve también variables a las que da valor otra.
        self.se_asignan = set()

    def parar_en_ellos(self, funciones, sitios, avisar):
        """Una parada en la primera instrucción de cada traspaso, para saber si el programa pasa por él."""
        paradas = {}
        for traspaso in self.traspasos:
            da_valor = traspaso['hace'] == 'asigna' and traspaso['parte'] == []
            sin_codigo = True
            for funcion in funciones:
                for inicio, fin in sitios.de(traspaso, funcion.inicio, funcion.bloque.end):
                    sin_codigo = False
                    paradas.setdefault((inicio, fin), []).append(traspaso)
                    if da_valor:
                        self.se_asignan.add((funcion.inicio, traspaso['variable'], traspaso['declarada']))
            if sin_codigo:
                self.sin_codigo.setdefault((traspaso['archivo'], traspaso['linea']), []).append(traspaso)
        for (inicio, fin), traspasos in paradas.items():
            AlTraspasar(inicio, fin, traspasos, avisar)

    def pasar(self, activacion, archivo, linea, entera):
        """El programa ha hecho lo de una línea o, si no entera, ha llegado a una llamada que hay en ella."""
        for traspaso in self.sin_codigo.get((archivo, linea), []):
            if entera or traspaso['hace'] == 'mueve':
                activacion.traspasar(traspaso)

    def estado(self, activacion, marco, simbolo):
        partes = activacion.partes_movidas.get((simbolo.name, simbolo.line))
        if partes is not None:
            return 'movido' if () in partes else 'vivo'
        espera = (inicio_de(marco), simbolo.name, simbolo.line) in self.se_asignan
        nunca = (archivo_de_simbolo(simbolo), simbolo.name, simbolo.line) in self.sin_valor
        return 'sin-inicializar' if nunca or (espera and not simbolo.is_argument) else 'vivo'


class Pilas:
    def __init__(self, funciones, marcas, se_sigue):
        self.funciones = funciones
        # Si el programa se va a parar en todas las líneas de la función de un marco.
        self.se_sigue = se_sigue
        self.marcas = marcas
        self.activaciones = {}
        self.numeradas = 0
        self.al_comienzo = True
        # Si acaba de volver una llamada y no se ha ejecutado nada más de la línea que la hizo.
        self.acaba_de_volver = False

    def al_traspasar(self, marco, inicio, fin, traspasos):
        self.activaciones.setdefault(cfa_de(marco), Activacion()).llegar(inicio, fin, traspasos)

    def al_entrar(self, cfa, marco):
        self.activaciones[cfa] = Activacion()
        if EN_RUST and RELLENO is not None:
            # Si algo sale como vivo sin que nadie lo haya escrito, la segunda pasada lo nota.
            llenar_pila(marco, self.funciones[marco.pc()].reserva)

    def nombre_de(self, marco):
        funcion = self.funciones.get(inicio_de(marco))
        nombre = funcion.nombre if funcion is not None else nombre_de(marco)
        return rust.nombre_de_funcion(nombre, tipo_de_self(marco)) if EN_RUST else nombre

    def marcos(self):
        """Los del hilo actual, del más antiguo al más reciente, con su CFA."""
        marcos = []
        marco = gdb.newest_frame()
        while marco is not None:
            marcos.append((marco, cfa_de(marco)))
            marco = marco.older()
        marcos.reverse()
        return marcos

    def activacion_de(self, cfa):
        activacion = self.activaciones.setdefault(cfa, Activacion())
        if activacion.numero is None:
            self.numeradas += 1
            activacion.numero = self.numeradas
        return activacion

    def variables(self, marco, activacion):
        """
        Lo que está a la vista en un marco: (variable, estado, si ha nacido). Primero los argumentos;
        después, por líneas.

        Una variable tiene sitio en la pila desde que empieza la función, pero nace al llegar a la línea que
        la declara. Hasta entonces GCC puede usar ese sitio para otra cosa. En la segunda pasada se rellena al
        nacer, y lo que siga sin inicializar se sabe después mirando qué conserva el relleno.
        """
        if EN_RUST:
            return self.variables_de_rust(marco, activacion)
        pc = marco.pc()
        linea = marco.find_sal().line
        el_ultimo = marco == gdb.newest_frame()
        suya = self.funciones.get(inicio_de(marco))
        # Una declaración sin valor inicial, como «int x;», no tiene código y se da por pasada al ir más allá.
        # Las demás hay que verlas: si no se ha estado en su línea es que un salto la ha evitado.
        con_codigo = suya.lineas if suya is not None and self.se_sigue(marco) else set()
        encontradas = []
        presentes = set()
        # Dentro de una lambda, GDB cuenta también lo que ha capturado. Eso está en la lambda, no en este marco.
        desde = linea_de_la_funcion(marco)
        bloque = marco.block()
        while bloque is not None:
            funcion = self.funciones.get(bloque.start) if bloque.function is not None else None
            empieza = pc == (funcion.cuerpo if funcion is not None else bloque.start)
            for simbolo in bloque:
                if not (simbolo.is_variable or simbolo.is_argument) or simbolo.addr_class == gdb.SYMBOL_LOC_STATIC:
                    continue
                if simbolo.name.startswith('__for_') or simbolo.type is None:
                    continue
                if not simbolo.is_argument and simbolo.line <= desde and not self.es_del_marco(simbolo, marco):
                    continue
                clave = (bloque.start, simbolo.name, simbolo.line)
                presentes.add(clave)
                se_conocia = clave in activacion.vistas
                if simbolo.is_argument:
                    activacion.vistas[clave] = True
                elif not se_conocia or (empieza and funcion is None):
                    activacion.vistas[clave] = False
                ha_nacido = activacion.vistas[clave]
                pasada = linea > simbolo.line and simbolo.line not in con_codigo
                recien_nacida = not ha_nacido and (linea == simbolo.line or pasada)
                if recien_nacida:
                    ha_nacido = activacion.vistas[clave] = True
                    # Al comienzo de su bloque o de su línea, nadie le ha dado valor todavía.
                    if el_ultimo and (empieza or (self.al_comienzo and se_conocia)):
                        self.nacer(simbolo, marco)
                    else:
                        recien_nacida = False
                encontradas.append((simbolo, 'vivo' if ha_nacido and not recien_nacida else 'sin-inicializar', ha_nacido))
            if bloque.function is not None:
                break
            bloque = bloque.superblock
        for clave in [clave for clave in activacion.vistas if clave not in presentes]:
            del activacion.vistas[clave]
        encontradas.sort(key=lambda visto: (not visto[0].is_argument, visto[0].line))
        return encontradas

    def variables_de_rust(self, marco, activacion):
        """Una variable tiene valor desde que el programa pasa por la instrucción que se lo da hasta que la mueve."""
        en_una_llamada = marco != gdb.newest_frame() or (self.acaba_de_volver and not self.al_comienzo)
        activacion.poner_al_dia(marco.pc(), en_una_llamada)
        lugar = marco.find_sal()
        archivo = archivo_de(lugar)
        antes, activacion.linea = activacion.linea, (archivo, lugar.line, marco.pc())
        # Dentro de una línea se avanza; si se vuelve atrás, es que empieza otra vez.
        if antes is not None and (antes[:2] != activacion.linea[:2] or marco.pc() < antes[2]):
            VIDAS.pasar(activacion, *antes[:2], True)
        if en_una_llamada:
            VIDAS.pasar(activacion, archivo, lugar.line, False)
        encontradas = [
            (simbolo, VIDAS.estado(activacion, marco, simbolo), True)
            for simbolo, nombre in self.simbolos_de_rust(marco)
            if nombre is not None
        ]
        # La que se declara sin valor vuelve a no tenerlo cuando un bucle la declara otra vez.
        presentes = {(simbolo.name, simbolo.line) for simbolo, _, _ in encontradas}
        for _, variable, declarada in VIDAS.sin_valor:
            if (variable, declarada) not in presentes:
                activacion.partes_movidas.pop((variable, declarada), None)
        encontradas.sort(key=lambda visto: (not visto[0].is_argument, visto[0].line))
        return encontradas

    def simbolos_de_rust(self, marco):
        """Las variables a la vista, cada una con su nombre en el programa. None si no la ha escrito nadie."""
        bloque = marco.block()
        while bloque is not None:
            for simbolo in bloque:
                if not (simbolo.is_variable or simbolo.is_argument) or simbolo.addr_class == gdb.SYMBOL_LOC_STATIC:
                    continue
                if simbolo.type is None or archivo_de_simbolo(simbolo) is None:
                    continue
                yield simbolo, rust.nombre_de_variable(simbolo.name, texto_de_linea(simbolo.symtab, simbolo.line))
            if bloque.function is not None:
                break
            bloque = bloque.superblock

    def dato_de_rust(self, anotador, simbolo, marco, activacion, estado):
        valor = simbolo.value(marco)
        nombre = rust.nombre_de_variable(simbolo.name, texto_de_linea(simbolo.symtab, simbolo.line))
        es_puntero = valor.type.strip_typedefs().code == PUNTERO
        escrito = rust.PUNTEROS.variable(simbolo, marco.function().linkage_name) if es_puntero else None
        if rust.PUNTEROS.es_lo_de_dentro(simbolo, valor.type):
            nombre = f'*{nombre}'
        clave = simbolo.name, simbolo.line
        movidas = activacion.partes_movidas.get(clave, ())
        prestamos = activacion.prestamos.setdefault(clave, {})
        dato = anotador.variable(nombre, valor, estado, escrito=escrito, movidas=movidas, prestamos=prestamos)
        # Lo que ha capturado un cierre está donde lo dejó quien lo escribió, y no en este marco.
        return dato if simbolo.is_argument or self.es_del_marco(simbolo, marco) else sin_sitio(dato)

    def seguir_los_for(self, anotador, marco, activacion):
        """Un `for` que consume un Vec guarda lo que le queda por entregar en una variable que no ha escrito nadie."""
        for simbolo, nombre in self.simbolos_de_rust(marco):
            if nombre is None and VIDAS.estado(activacion, marco, simbolo) == 'vivo':
                anotador.recordar_lo_que_queda(simbolo.value(marco))

    def es_del_marco(self, simbolo, marco):
        direccion = sitio_de(simbolo.value(marco))
        return direccion is None or int(marco.read_register('rsp')) - 128 <= direccion < cfa_de(marco)

    def nacer(self, simbolo, marco):
        """Olvida lo que hubo en ese sitio y, en la segunda pasada, lo rellena."""
        if simbolo.type.dynamic:
            # Un array de longitud variable todavía no tiene sitio: saldrá de lo que hay debajo de la pila.
            if RELLENO is not None:
                llenar_pila(marco, BAJO_LA_PILA)
            return
        valor = simbolo.value(marco)
        direccion = sitio_de(valor)
        bytes_ = 8 if valor.type.strip_typedefs().code in REFERENCIAS else valor.type.sizeof
        if direccion is None or bytes_ == 0:
            return
        self.marcas.olvidar(direccion, bytes_)
        if RELLENO is not None:
            gdb.selected_inferior().write_memory(direccion, RELLENO * bytes_)

    def anotar(self, anotador, marcos):
        pila = []
        for marco, cfa in marcos:
            if not es_nuestro(marco):
                continue
            activacion = self.activacion_de(cfa)
            datos = []
            for simbolo, estado, ha_nacido in self.variables(marco, activacion):
                if estado == 'sin-inicializar' and simbolo.type.dynamic:
                    # Un array de longitud variable no tiene tamaño hasta que se pasa por su declaración.
                    continue
                try:
                    if EN_RUST:
                        dato = self.dato_de_rust(anotador, simbolo, marco, activacion, estado)
                    else:
                        dato = anotador.variable(simbolo.name, simbolo.value(marco), estado)
                except (gdb.error, gdb.MemoryError):
                    continue
                datos.append({**dato, 'linea': simbolo.line, 'nacida': ha_nacido})
            if EN_RUST:
                self.seguir_los_for(anotador, marco, activacion)
            if activacion.guardados is None:
                activacion.guardados = registros_guardados(marco)
            # Una función que no llama a nadie puede usar los 128 bytes que hay debajo de rsp sin reservarlos.
            suyos = [dato['direccion'] for dato in datos if dato['direccion'] is not None and dato['direccion'] < cfa]
            pila.append(
                {
                    'numero': activacion.numero,
                    'funcion': self.nombre_de(marco),
                    'archivo': archivo_de(marco.find_sal()),
                    'linea': marco.find_sal().line,
                    'inicio': min([int(marco.read_register('rsp')), *suyos]),
                    'fin': cfa,
                    'guardados': activacion.guardados,
                    'datos': datos,
                }
            )
        return pila


# — Los hilos —————————————————————————————————————————————————————————————————————————


def nombre_del_hilo(hilo):
    if hilo.num == 1:
        return 'principal'
    # Linux recorta los nombres a quince letras, y un hilo sin nombre propio hereda el del programa.
    programa = os.path.basename(gdb.current_progspace().filename)[:15]
    return hilo.name if hilo.name and hilo.name != programa else f'hilo {hilo.num}'


def hilo_actual():
    """El hilo en el que está GDB; None si acaba de terminar."""
    try:
        return gdb.selected_thread()
    except SystemError:
        return None


def futex_en_el_que_espera(pid, tid):
    """(dirección, valor esperado) si el hilo está dormido en un futex; None si no."""
    try:
        with open(f'/proc/{pid}/task/{tid}/syscall', encoding='ascii') as archivo:
            partes = archivo.read().split()
    except OSError:
        return None
    if len(partes) < 7 or partes[0] != str(FUTEX):
        return None
    return int(partes[1], 16), int(partes[3], 16) & 0xFFFFFFFF


class Vigilante:
    """
    Mientras un hilo avanza, los demás están parados. Si el que avanza se duerme en un futex, nadie lo va a
    despertar: este vigilante lo ve en /proc y lo para, para que el turno pase a otro.
    """

    CADA = 0.004
    SEGUIDAS = 3

    def __init__(self):
        self.pid = self.tid = 0
        self.activo = threading.Event()
        self.lo_ha_parado = False
        threading.Thread(target=self.vigilar, daemon=True).start()

    def vigilar(self):
        seguidas = 0
        while True:
            self.activo.wait()
            time.sleep(self.CADA)
            if not self.activo.is_set():
                seguidas = 0
                continue
            seguidas = seguidas + 1 if futex_en_el_que_espera(self.pid, self.tid) is not None else 0
            if seguidas >= self.SEGUIDAS:
                seguidas = 0
                self.lo_ha_parado = True
                self.activo.clear()
                os.kill(self.pid, signal.SIGSTOP)

    def __enter__(self):
        self.pid, self.tid, _ = gdb.selected_thread().ptid
        self.lo_ha_parado = False
        self.activo.set()
        return self

    def __exit__(self, *_):
        self.activo.clear()


# — La grabación ——————————————————————————————————————————————————————————————————————


class PasoPedido(gdb.Breakpoint):
    """Se para en la primera línea del cuerpo de una función del ejemplo."""


class AlEntrar(gdb.Breakpoint):
    """Avisa de que se ha llamado a una función, sin pararse: todavía en su primera instrucción."""

    def __init__(self, direccion, avisar):
        super().__init__(f'*{direccion:#x}', internal=True)
        self.avisar = avisar

    def stop(self):
        marco = gdb.newest_frame()
        self.avisar(int(marco.read_register('rsp')) + 8, marco)
        return False


class AlTraspasar(gdb.Breakpoint):
    """Avisa, sin pararse, de que una función de Rust va a mover una variable o a darle valor."""

    def __init__(self, inicio, fin, traspasos, avisar):
        super().__init__(f'*{inicio:#x}', internal=True)
        self.inicio, self.fin, self.traspasos, self.avisar = inicio, fin, traspasos, avisar

    def stop(self):
        self.avisar(gdb.newest_frame(), self.inicio, self.fin, self.traspasos)
        return False


class AlVolver(gdb.FinishBreakpoint):
    """
    Se para nada más volver una función del ejemplo a otra, a mitad de la línea que la llamó. Un «next» no lo
    haría: seguiría hasta la línea siguiente, y entonces ya no se sabe qué devolvió.
    """

    def __init__(self, marco, avisar):
        super().__init__(marco, internal=True)
        self.avisar = avisar

    def stop(self):
        self.avisar(self.return_value)
        return True

    def out_of_scope(self):
        pass


class Grabacion:
    def __init__(self):
        self.instantes = []
        self.fin = 'termina'
        self.senal = None
        self.codigo = None
        self.empezo = time.monotonic()
        self.esperan = {}
        self.ultimo_turno = 0
        self.ultima_senal = None
        self.devuelto = None
        self.acaba_de_volver = False
        self.anterior = None

    def preparar(self):
        for orden in (
            'set pagination off',
            'set confirm off',
            'set width 0',
            'set debuginfod enabled off',
            'set print null-stop on',
            f'set disable-randomization {"on" if RELLENO is None else "off"}',
            'set print vtbl off',
            # El marco de main se mide desde el de quien lo llama, que GDB suele callarse.
            'set backtrace past-main on',
            'handle all nostop noprint pass',
            f'handle {" ".join(SENALES_DE_FALLO)} stop print pass',
            'handle SIGSTOP stop print nopass',
        ):
            gdb.execute(orden, to_string=True)
        binario, _, argumentos = CONFIGURACION['programa'].partition(' ')
        gdb.execute(f'file {binario}', to_string=True)
        entorno = f'LD_PRELOAD={CONFIGURACION["registro"]}'
        if RELLENO is not None:
            entorno += f' ESTRATOS_RELLENO={RELLENO.hex()}'
        gdb.execute(f'set exec-wrapper env {entorno}', to_string=True)
        gdb.events.exited.connect(self.al_salir)
        gdb.events.stop.connect(self.al_parar)
        # Primero se para donde el cargador entrega el control: ya se sabe dónde ha quedado todo.
        entrada = '' if '<' in argumentos else '< /dev/null'
        pide = CONFIGURACION['alineacion']
        while True:
            gdb.execute(f'starti {argumentos} {entrada} > {CONFIGURACION["salida"]} 2>&1', to_string=True)
            self.alineacion = int(gdb.parse_and_eval('$sp')) % ALINEACION
            if pide is None or self.alineacion == pide:
                break
        entrada = gdb.Breakpoint('_start', internal=True)
        gdb.execute('continue', to_string=True)
        entrada.delete()

    def al_salir(self, suceso):
        # Una señal que el programa maneja no lo mata: solo cuenta la que acaba con él.
        self.codigo = getattr(suceso, 'exit_code', None)
        mortal = gdb.convenience_variable('_exitsignal')
        self.senal = None if self.codigo is not None or mortal is None else signal.Signals(int(mortal)).name

    def al_parar(self, suceso):
        senal = getattr(suceso, 'stop_signal', None)
        self.ultima_senal = senal if senal in SENALES_DE_FALLO else None

    def poner_paradas(self):
        ZONAS.mirar()
        self.marcas = Marcas()
        self.funciones = funciones_del_ejemplo()
        self.globales = globales_del_ejemplo(self.funciones)
        self.secciones = secciones_del_ejecutable()
        self.pilas = Pilas(self.funciones, self.marcas, self.funcion_pedida)
        self.dinamica = Dinamica(self.marcas)
        cuerpos = {funcion.cuerpo for funcion in self.funciones.values()}
        self.vueltas = set().union(*(funcion.vueltas() for funcion in self.funciones.values())) - cuerpos
        self.paradas = cuerpos | self.vueltas
        for funcion in self.funciones.values():
            AlEntrar(funcion.inicio, self.pilas.al_entrar)
        for direccion in self.paradas:
            PasoPedido(f'*{direccion:#x}', internal=True)
        if CONFIGURACION['lenguaje'] == 'cpp':
            for direccion, clase, hecho in metodos_que_marcan(cuanto_se_ha_movido()):
                AlEntrar(direccion, self.marcas.al_entrar(clase, hecho))
        if EN_RUST and CONFIGURACION['objeto'] is not None:
            rust.PUNTEROS = rust.Punteros(leer_depuracion('info', CONFIGURACION['objeto']))
            lineas = leer_depuracion('rawline', gdb.current_progspace().filename)
            del_ejemplo = lambda ruta: ARCHIVOS.get(os.path.normpath(os.path.join(CARPETA, ruta)))
            sitios = rust.Sitios(lineas, del_ejemplo, cuanto_se_ha_movido())
            VIDAS.parar_en_ellos(self.funciones.values(), sitios, self.pilas.al_traspasar)
        gdb.execute('set scheduler-locking on', to_string=True)

    # Avanzar

    def se_pide(self, marco):
        if FUNCIONES:
            nombre = re.sub(r'\(.*$', '', nombre_de(marco))
            if nombre not in FUNCIONES and nombre.split('::')[-1] not in FUNCIONES:
                return False
        if LINEAS:
            tramo = LINEAS.get(archivo_de(marco.find_sal()))
            return tramo is not None and tramo[0] <= marco.find_sal().line <= tramo[1]
        return True

    def funcion_pedida(self, marco):
        if not FUNCIONES:
            return True
        nombre = re.sub(r'\(.*$', '', nombre_de(marco))
        return nombre in FUNCIONES or nombre.split('::')[-1] in FUNCIONES

    def ordenar(self, orden):
        """Ejecuta una orden de avance. Dice si el hilo se ha quedado esperando a otro."""
        self.ultima_orden = orden
        with VIGILANTE as vigilante:
            try:
                gdb.execute(orden, to_string=True)
            except gdb.error as error:
                if vivo() and 'thread exited' not in str(error).lower():
                    raise
        return vigilante.lo_ha_parado

    def salir_de_la_biblioteca(self):
        """Sigue hasta volver al código del ejemplo, o hasta que lo llamen, si ya no queda nada suyo debajo."""
        marco = gdb.newest_frame()
        ajeno = None
        while marco is not None and not es_nuestro(marco):
            ajeno = marco
            marco = marco.older()
        if marco is None:
            return self.ordenar('continue')
        ajeno.select()
        return self.ordenar('finish')

    def avanzar(self, hilo):
        """
        Lleva un hilo hasta la próxima línea del ejemplo que va a ejecutar. Devuelve si ha llegado a una;
        si no, es que el hilo ha terminado o se ha quedado esperando.
        """
        numero = hilo.num
        hilo.switch()
        self.acaba_de_volver = False
        primera = self.esperan.pop(numero, None) is None and es_nuestro(gdb.newest_frame())
        if primera:
            esperando = self.ordenar('next') if self.funcion_pedida(gdb.newest_frame()) else self.ordenar('finish')
        else:
            esperando = self.salir_de_la_biblioteca()
        while vivo():
            if esperando:
                self.esperan[numero] = futex_en_el_que_espera(*gdb.selected_thread().ptid[:2])
                return False
            actual = hilo_actual()
            if actual is None or actual.num != numero:
                return False
            if self.ultima_senal is not None and not es_nuestro(gdb.newest_frame()):
                return True
            marco = gdb.newest_frame()
            if self.acaba_de_volver and self.funcion_pedida(marco):
                return True
            if not es_nuestro(marco):
                esperando = self.salir_de_la_biblioteca()
            elif self.ultima_orden == 'finish' and marco.pc() not in self.paradas and not empieza_linea_tras_llamar(marco):
                # A mitad de una línea, al volver de una biblioteca: falta acabarla. «next» solo se para donde
                # empieza otra.
                esperando = self.ordenar('next')
            elif not self.funcion_pedida(marco):
                esperando = self.ordenar('finish')
            else:
                return True
        return False

    def puede_seguir(self, hilo):
        espera = self.esperan.get(hilo.num)
        if espera is None:
            return True
        direccion, valor = espera
        try:
            return int.from_bytes(leer(direccion, 4), 'little') != valor
        except gdb.MemoryError:
            return True

    def siguiente_hilo(self):
        """Por turnos: el que va después del último que se ha movido y no está esperando a otro."""
        hilos = sorted(gdb.selected_inferior().threads(), key=lambda hilo: (hilo.num <= self.ultimo_turno, hilo.num))
        for hilo in hilos:
            if self.puede_seguir(hilo):
                return hilo
        return None

    def grabar(self):
        self.preparar()
        self.poner_paradas()
        while vivo():
            if time.monotonic() - self.empezo > CONFIGURACION['segundos']:
                self.fin = 'tiempo'
                break
            hilo = self.siguiente_hilo()
            if hilo is None:
                self.fin = 'bloqueo'
                self.anotar()
                break
            self.ultimo_turno = hilo.num
            self.ultima_senal = None
            if not self.avanzar(hilo) or not vivo():
                continue
            marco = gdb.newest_frame()
            if EN_RUST and es_nuestro(marco) and (self.sigue_en_la_linea(marco) or self.solo_vuelve(marco)):
                self.seguir()
                continue
            if es_nuestro(marco) and not self.se_pide(marco):
                self.seguir()
                self.esperar_su_vuelta()
                continue
            if len(self.instantes) == CONFIGURACION['instantes']:
                self.fin = 'instantes'
                break
            self.anotar()
            self.esperar_su_vuelta()
        if vivo():
            gdb.execute('kill', to_string=True)
        self.guardar()

    def sigue_en_la_linea(self, marco):
        """
        rustc anota por separado cada trozo de una línea, y «next» se para en ellos. Si el programa avanza dentro
        de la misma, no hay nada nuevo que enseñar; si ha vuelto atrás, es otra vuelta de un bucle.
        """
        ahora = cfa_de(marco), marco.find_sal().line, marco.pc()
        antes, self.anterior = self.anterior, ahora
        return antes is not None and antes[:2] == ahora[:2] and antes[2] < ahora[2] and not self.acaba_de_volver

    def solo_vuelve(self, marco):
        """rustc da a la línea de un bucle el salto con el que acaba cada vuelta. Ahí todavía no se ha llegado a ella."""
        [instruccion] = marco.architecture().disassemble(marco.pc())
        salto = re.match(r'jmp\s+0x([0-9a-f]+)', instruccion['asm'])
        funcion = self.funciones.get(inicio_de(marco))
        return salto is not None and funcion is not None and funcion.linea_de(int(salto.group(1), 16)) == marco.find_sal().line

    def esperar_su_vuelta(self):
        """La primera vez que se ve una llamada, prepara la recogida de lo que devuelva."""
        marco = gdb.newest_frame()
        if not es_nuestro(marco) or marco.older() is None:
            return
        activacion = self.pilas.activacion_de(cfa_de(marco))
        if activacion.espera_su_vuelta or not es_nuestro(marco.older()):
            return
        activacion.espera_su_vuelta = True

        def recoger(valor):
            self.acaba_de_volver = True
            if valor is None or (EN_RUST and not rust.se_sabe_lo_que_devuelve(valor.type)):
                return
            try:
                dato = Anotador(self.marcas).variable('', valor)
                if dato['partes'] and not dato['valor']:
                    dato['valor'] = '' if con_punteros(valor.type) else texto_de(valor)
                self.devuelto = {'marco': activacion.numero, 'dato': {**dato, 'partes': []}}
            except (gdb.error, gdb.MemoryError):
                pass

        AlVolver(marco, recoger)

    # Anotar

    def al_comienzo_de_una_linea(self):
        """Si no se ha ejecutado nada de la línea en la que está el programa."""
        marco = gdb.newest_frame()
        if marco.pc() in self.vueltas:
            return False
        return not self.acaba_de_volver or empieza_linea_tras_llamar(marco)

    def seguir(self):
        """Anota qué variables nacen y mueren en una línea que no se va a enseñar."""
        ZONAS.mirar()
        self.pilas.al_comienzo = self.al_comienzo_de_una_linea()
        self.pilas.acaba_de_volver = self.acaba_de_volver
        for marco, cfa in self.pilas.marcos():
            if es_nuestro(marco):
                self.pilas.variables(marco, self.pilas.activacion_de(cfa))

    def salida(self):
        with open(CONFIGURACION['salida'], encoding='utf-8', errors='replace') as escrito:
            return escrito.read()

    def anotar(self):
        ZONAS.mirar()
        self.pilas.al_comienzo = self.al_comienzo_de_una_linea()
        self.pilas.acaba_de_volver = self.acaba_de_volver
        anotador = Anotador(self.marcas, self.dinamica)
        actual = gdb.selected_thread()
        otros = [hilo for hilo in sorted(gdb.selected_inferior().threads(), key=lambda hilo: hilo.num) if hilo.num != actual.num]
        activos = set()
        for hilo in [actual, *otros]:
            hilo.switch()
            # Cambiar de hilo invalida los marcos que se tenían: de cada uno se saca lo que haga falta ya.
            activos |= {(cfa, marco.name()) for marco, cfa in self.pilas.marcos()}
        self.marcas.ponerse_al_dia(activos)
        self.dinamica.ponerse_al_dia()
        hilos = []
        regiones = []
        for hilo in [actual, *otros]:
            hilo.switch()
            pila = self.pilas.anotar(anotador, self.pilas.marcos())
            if not pila:
                continue
            reciente = gdb.newest_frame()
            suyo = next(marco for marco in caminar(reciente) if es_nuestro(marco))
            hilos.append(
                {
                    'numero': hilo.num,
                    'nombre': nombre_del_hilo(hilo),
                    'archivo': archivo_de(suyo.find_sal()),
                    'linea': reciente.find_sal().line if es_nuestro(reciente) else None,
                    'pila': pila,
                }
            )
            regiones.extend(self.region_del_hilo(anotador, hilo))
        actual.switch()
        if not hilos:
            return
        regiones = self.regiones(anotador) + regiones
        contenidos = self.dinamica.contenidos(anotador)
        regiones = self.con_textos(anotador, regiones)
        self.instantes.append(
            {
                'hilos': hilos,
                'regiones': regiones,
                'bloques': self.dinamica.anotar(contenidos),
                'devuelto': self.devuelto,
                'salida': self.salida(),
            }
        )
        self.devuelto = None

    def global_(self, anotador, simbolo, funcion):
        try:
            valor = simbolo.value()
            direccion = sitio_de(valor)
            if direccion is None or valor.type.sizeof == 0:
                return None
            nombre = simbolo.name.split('::')[-1] if EN_RUST else simbolo.name
            return {**anotador.variable(nombre, valor), 'funcion': None if EN_RUST else funcion, 'constante': False}
        except (gdb.error, gdb.MemoryError):
            return None

    def regiones(self, anotador):
        por_seccion = {}
        for simbolo, funcion in self.globales:
            if simbolo.addr_class != gdb.SYMBOL_LOC_STATIC:
                continue
            dato = self.global_(anotador, simbolo, funcion)
            seccion = None if dato is None else self.seccion_de(dato['direccion'])
            if seccion is not None and dato['direccion'] not in {otro['direccion'] for otro in por_seccion.get(seccion, [])}:
                por_seccion.setdefault(seccion, []).append(dato)
        return [
            {'seccion': seccion, 'hilo': None, 'inicio': self.secciones[seccion][0], 'datos': por_seccion[seccion]}
            for seccion in SECCIONES
            if seccion in por_seccion
        ]

    def region_del_hilo(self, anotador, hilo):
        datos = [
            dato
            for simbolo, funcion in self.globales
            if simbolo.addr_class != gdb.SYMBOL_LOC_STATIC
            for dato in [self.global_(anotador, simbolo, funcion)]
            if dato is not None
        ]
        if not datos:
            return []
        return [{'seccion': '.tdata', 'hilo': hilo.num, 'inicio': int(gdb.parse_and_eval('$fs_base')), 'datos': datos}]

    def seccion_de(self, direccion):
        for nombre, (inicio, fin) in self.secciones.items():
            if inicio <= direccion < fin:
                return nombre
        return None

    def con_textos(self, anotador, regiones):
        """Los textos entre comillas a los que apunta algún puntero a char, como piezas de .rodata."""
        if '.rodata' not in self.secciones:
            return regiones
        inicio, fin = self.secciones['.rodata']
        textos = {}
        letra = letra_de_c()
        for direccion, apuntado in list(anotador.punteros):
            if not inicio <= direccion < fin or not es_letra(apuntado) or direccion in textos:
                continue
            if EN_RUST:
                # Un texto de Rust no acaba en cero: cuánto mide lo dice quien apunta a él.
                largo = anotador.largos.get(direccion, 0)
                if not 0 < largo <= LETRAS_DE_UN_TEXTO:
                    continue
                texto = leer(direccion, largo).decode('utf-8', 'replace')
                largo -= 1
            else:
                texto = gdb.Value(direccion).cast(letra.pointer()).string('utf-8', 'replace')
                largo = len(texto.encode('utf-8'))
            valor = gdb.Value(direccion).cast(letra.array(largo).pointer()).dereference()
            textos[direccion] = {**anotador.variable(json.dumps(texto, ensure_ascii=False), valor), 'funcion': None, 'constante': True}
        if not textos:
            return regiones
        suya = next((region for region in regiones if region['seccion'] == '.rodata'), None)
        if suya is not None:
            suya['datos'].extend(textos.values())
            return regiones
        nueva = {'seccion': '.rodata', 'hilo': None, 'inicio': inicio, 'datos': list(textos.values())}
        cual = sum(1 for region in regiones if region['seccion'] in ('.data', '.bss'))
        return [*regiones[:cual], nueva, *regiones[cual:]]

    def guardar(self):
        resultado = {
            'instantes': self.instantes,
            'zonas': ZONAS.juntas(),
            'monton': ZONAS.monton,
            'fin': self.fin,
            'alineacion': self.alineacion,
            'codigo': self.codigo,
            'senal': self.senal,
            'salida': self.salida(),
        }
        with open(CONFIGURACION['resultado'], 'w', encoding='utf-8') as archivo:
            archivo.write(json.dumps(resultado, ensure_ascii=False))


def cuanto_se_ha_movido():
    """La diferencia entre donde está el programa y las direcciones que hay escritas en su ejecutable."""
    listado = subprocess.run(['nm', gdb.current_progspace().filename], capture_output=True, text=True, check=True).stdout
    enlazado = next(int(linea.split()[0], 16) for linea in listado.split('\n') if linea.endswith(' _start'))
    return int(evaluar('(unsigned long)&_start')) - enlazado


def leer_depuracion(que, archivo):
    orden = ['readelf', f'--debug-dump={que}', archivo]
    en_ingles = {**os.environ, 'LC_ALL': 'C'}
    return subprocess.run(orden, capture_output=True, text=True, check=True, env=en_ingles).stdout


def empieza_linea_tras_llamar(marco):
    """Una función puede volver justo donde empieza la línea siguiente a la que la llamó."""
    return gdb.find_pc_line(marco.pc() - 1).line != marco.find_sal().line


def tipo_de_self(marco):
    """El tipo de `self`, si la función es un método de Rust que lo recibe."""
    try:
        tipo = marco.read_var('self').type
        return tipo.target() if tipo.code == PUNTERO else tipo
    except ValueError:
        return None


def linea_de_la_funcion(marco):
    funcion = marco.function()
    return 0 if funcion is None else funcion.line


def inicio_de(marco):
    """La primera instrucción de la función de un marco."""
    bloque = marco.block()
    while bloque.function is None:
        bloque = bloque.superblock
    return bloque.start


def con_punteros(tipo):
    limpio = tipo.strip_typedefs()
    if limpio.code in (PUNTERO, *REFERENCIAS):
        return True
    if limpio.code == ARRAY:
        return con_punteros(limpio.target())
    return limpio.code in (STRUCT, UNION) and any(con_punteros(campo.type) for campo in limpio.fields() if hasattr(campo, 'bitpos'))


def caminar(marco):
    while marco is not None:
        yield marco
        marco = marco.older()


VIDAS = Vidas(CONFIGURACION['vidas'] or {'traspasos': [], 'sinValor': []})
VIGILANTE = Vigilante()
Grabacion().grabar()
