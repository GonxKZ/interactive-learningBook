"""
Lo que hay que saber de Rust para seguirlo con GDB: cómo se llaman las cosas en el código y en la información
de depuración, qué campos de la biblioteca dicen algo, y qué guarda ahora un enum.

No anota nada: de cada valor dice cómo enseñarlo, y `observar_gdb.py` hace el resto.
"""

import json
import re
import struct
from typing import NamedTuple

import gdb

STRUCT, UNION, ENUM = gdb.TYPE_CODE_STRUCT, gdb.TYPE_CODE_UNION, gdb.TYPE_CODE_ENUM
PUNTERO = gdb.TYPE_CODE_PTR
LETRAS_DE_UN_TEXTO = 200

DE_BIBLIOTECA = re.compile(r'^(std|core|alloc|hashbrown)::')
# Lo que la biblioteca añade a un tipo cuando nadie lo pide.
POR_OMISION = re.compile(r', (?:alloc::alloc::Global|std::hash::random::RandomState)\b')
MODULOS = re.compile(r'(?:\b\w+::)+(?=[\w{])')
CIERRE = re.compile(r'\{closure_env#\d+\}(?:<.*>)?')

CADENA = re.compile(r'^alloc::string::String$')
VECTOR = re.compile(r'^alloc::vec::Vec<')
TABLA = re.compile(r'^(std|hashbrown)::(collections::hash::)?(map|set)::Hash(Map|Set)<')
TROZO = re.compile(r'^(&(mut )?|alloc::(boxed::Box|rc::Rc|sync::Arc)<)\[')
TEXTO = re.compile(r'^(&(mut )?|alloc::(boxed::Box|rc::Rc|sync::Arc)<)str\b')
CON_TABLA = re.compile(r'^(&(mut )?|\*(const|mut) |alloc::boxed::Box<)\(?dyn ')
# Tipos de la biblioteca cuyo interior no dice nada a quien lee.
OPACO = re.compile(r'^(std|alloc)::(thread|fs|io|net|process|time|sync::mpsc|sync::poison::condvar)::')
SIN_APELLIDO = re.compile(r'^core::(option::Option|result::Result)<')


# — Los nombres ———————————————————————————————————————————————————————————————————————


def nombre_de_tipo(tipo):
    """«alloc::vec::Vec<mira::Punto, alloc::alloc::Global>» → «Vec<Punto>», como se escribe en el programa."""
    escrito = acortar(tipo.name or str(tipo))
    # Un Cell y un RefCell guardan lo suyo en un UnsafeCell, que no cambia nada de lo que hay.
    return re.sub(r'^UnsafeCell<(.*)>$', r'\1', escrito)


def acortar(escrito):
    return CIERRE.sub('cierre', MODULOS.sub('', POR_OMISION.sub('', escrito)))


class Punteros:
    """
    `&T`, `&mut T`, `Box<T>` y `*mut T` son la misma dirección para el procesador. En qué se distinguen está en el
    nombre que rustc les pone en la información de depuración, y GDB lo tira. Aquí se recupera, leyéndolo de la
    salida de readelf: de cada variable y de cada campo que es un puntero, cómo se llama su tipo.
    """

    def __init__(self, listado):
        self.de_campos, self.de_variables, self.de_fuera = {}, {}, {}
        todas, usos, encima = {}, [], []
        etiqueta = None
        for linea in listado.split('\n'):
            entrada = ENTRADA.match(linea)
            if entrada is not None:
                nivel, sitio, etiqueta = int(entrada['nivel']), int(entrada['sitio'], 16), entrada['etiqueta']
                del encima[nivel:]
                encima.extend([None] * (nivel - len(encima)))
                encima.append(dict.fromkeys(('nombre', 'enlace', 'linea', 'tipo', 'declarada')) | {'etiqueta': etiqueta})
                todas[sitio] = encima[-1]
                if etiqueta in ('member', 'variable', 'formal_parameter'):
                    usos.append(([una for una in encima[1:-1] if una is not None], encima[-1]))
                continue
            atributo = ATRIBUTO.match(linea)
            if atributo is None or not encima or encima[-1] is None:
                continue
            clase, valor = atributo['clase'], atributo['valor']
            if clase == 'name':
                encima[-1]['nombre'] = re.sub(r'^\(.*?\): ', '', valor).strip()
            elif clase == 'linkage_name':
                encima[-1]['enlace'] = re.sub(r'^\(.*?\): ', '', valor).strip()
            elif clase == 'decl_line':
                encima[-1]['linea'] = int(valor)
            elif clase == 'type':
                encima[-1]['tipo'] = int(valor.strip('<> \t'), 16)
            elif clase == 'specification':
                # Un método se declara dentro de su tipo, y ahí es donde está su nombre.
                encima[-1]['declarada'] = int(valor.strip('<> \t'), 16)
        for duenos, uso in usos:
            puntero = todas.get(uso['tipo'])
            if puntero is None or puntero['etiqueta'] != 'pointer_type' or puntero['nombre'] is None:
                continue
            escrito = acortar(puntero['nombre'])
            if uso['etiqueta'] == 'member':
                con_nombre = [uno['nombre'] or '?' for uno in duenos if uno['etiqueta'] in CON_NOMBRE]
                self.de_campos['::'.join(con_nombre), uso['nombre']] = escrito
            else:
                funcion = next((uno for uno in reversed(duenos) if uno['etiqueta'] == 'subprogram'), SIN_NOMBRE)
                funcion = funcion['enlace'] or todas.get(funcion['declarada'], SIN_NOMBRE)['enlace']
                self.de_variables[funcion, uso['nombre'], uso['linea']] = escrito
                self.de_fuera.setdefault((uso['nombre'], uso['linea']), set()).add(escrito)

    def campo(self, tipo, nombre):
        return self.de_campos.get((tipo.name, nombre))

    def variable(self, simbolo, funcion):
        """Dos variables de funciones distintas pueden llamarse igual y estar en la misma línea de su archivo."""
        return self.de_variables.get((funcion, simbolo.name, simbolo.line))

    def es_lo_de_dentro(self, simbolo, tipo):
        """Si un cierre no ha capturado la variable de fuera, que es una referencia o una `Box`, sino lo que hay detrás."""
        suyo = nombre_de_tipo(tipo)
        de_fuera = self.de_fuera.get((simbolo.name, simbolo.line), ())
        return any(uno in (f'&{suyo}', f'&mut {suyo}', f'Box<{suyo}>') for uno in de_fuera)


ENTRADA = re.compile(r'\s*<(?P<nivel>[0-9a-f]+)><(?P<sitio>[0-9a-f]+)>: Abbrev Number: \d+ \(DW_TAG_(?P<etiqueta>\w+)\)')
ATRIBUTO = re.compile(r'\s*<[0-9a-f]+>\s+DW_AT_(?P<clase>\w+)\s*: (?P<valor>.*)')
CON_NOMBRE = ('namespace', 'structure_type', 'union_type')
SIN_NOMBRE = {'enlace': None, 'declarada': None}
PUNTEROS = Punteros('')


class Sitios:
    """
    En qué instrucciones está lo que sale de cada línea y cada columna. GDB solo da la línea, y en una caben dos
    ramas de las que se ejecuta una. Sale de la tabla de líneas del ejecutable, como la escribe readelf.
    """

    def __init__(self, listado, de_quien, donde):
        """
        «de_quien» da, de la ruta que hay en la tabla, el archivo del ejemplo, o None si no es suyo. «donde» es cuánto
        se ha movido el programa al cargarlo.
        """
        self.tramos = {}
        carpetas, nombres, suyos = {}, {}, {}
        leyendo = None
        direccion = linea = columna = archivo = 0
        abierto = None

        def poner(clave):
            nonlocal abierto
            if abierto is not None and abierto[0] != clave:
                if abierto[1] < direccion and abierto[0][0] is not None:
                    self.tramos.setdefault(abierto[0], []).append((abierto[1] + donde, direccion + donde))
                abierto = None
            if abierto is None and clave is not None:
                abierto = (clave, direccion)

        for texto in listado.split('\n'):
            if texto.startswith('  Offset:'):
                carpetas, nombres, suyos, leyendo = {}, {}, {}, None
            elif texto.startswith(' The Directory Table'):
                leyendo = carpetas
            elif texto.startswith(' The File Name Table'):
                leyendo = nombres
            elif texto.startswith(' Line Number Statements'):
                rutas = {cual: '/'.join(filter(None, (carpetas.get(de), nombre))) for cual, (de, nombre) in nombres.items()}
                suyos = {cual: de_quien(ruta) for cual, ruta in rutas.items() if de_quien(ruta) is not None}
                direccion, linea, columna, archivo, abierto, leyendo = 0, 1, 0, 1, None, None
            elif leyendo is not None:
                partes = texto.split('\t')
                if partes[0].strip().isdigit():
                    numero = int(partes[0])
                    leyendo[numero] = partes[-1] if leyendo is carpetas else (int(partes[1]), partes[-1])
            elif suyos:
                orden = INSTRUCCION.match(texto)
                if orden is None:
                    continue
                a_donde = orden['fija'] or orden['salta'] or orden['sigue']
                otra_linea = orden['otra'] or orden['salto']
                if a_donde is not None:
                    direccion = int(a_donde, 16)
                if otra_linea is not None:
                    linea = int(otra_linea)
                elif orden['columna'] is not None:
                    columna = int(orden['columna'])
                elif orden['archivo'] is not None:
                    archivo = int(orden['archivo'])
                elif orden['final'] is not None:
                    poner(None)
                    direccion, linea, columna, archivo = 0, 1, 0, 1
                if orden['fila'] is not None:
                    poner((suyos.get(archivo), linea, columna))

    def de(self, traspaso, inicio, fin):
        """
        Los tramos de una función en los que puede ocurrir un traspaso. De un mismo sitio del código salen a veces
        varios. Si hay menos de los que cuenta el compilador, faltan los primeros: la referencia que mira la guarda
        de un `match` no siempre da código. Si hay más, es que alguno se ha partido, y valen todos los que puedan
        ser el suyo: por los que no lo son, el programa no pasa o ya ha pasado por el bueno.
        """
        clave = traspaso['archivo'], traspaso['linea'], traspaso['columna']
        suyos = sorted(tramo for tramo in self.tramos.get(clave, ()) if inicio <= tramo[0] < fin)
        sobran = len(suyos) - traspaso['veces']
        if sobran < 0:
            return suyos[max(0, traspaso['vez'] + sobran) :][:1]
        return suyos[traspaso['vez'] : traspaso['vez'] + sobran + 1]


INSTRUCCION = re.compile(
    r'\s+\[0x[0-9a-f]+\]\s+(?:'
    r'(?P<final>Extended opcode 1: )|Extended opcode 2: set Address to (?P<fija>0x[0-9a-f]+)|'
    r'(?P<fila>Special opcode \d+: advance Address by \d+ to |Copy)(?:(?P<salta>0x[0-9a-f]+)(?:\[\d+\])? and Line by -?\d+ to (?P<salto>\d+))?|'
    r'Advance PC by .* to (?P<sigue>0x[0-9a-f]+)|Advance Line by -?\d+ to (?P<otra>\d+)|'
    r'Set column to (?P<columna>\d+)|Set File Name to entry (?P<archivo>\d+) )'
)


def nombre_de_variable(nombre, declaracion):
    """
    Cómo se llama en el programa una variable que se declara en esa línea. Lo que un cierre captura de `p.nombre` se
    llama «p__nombre». None si no la ha escrito nadie: un `for` y una macro añaden las suyas.
    """
    entera, _, campos = nombre.partition('__')
    for escrita, detras in ((nombre, ''), (entera, campos)):
        # La del «for» se llama «iter», y en «for n in v.iter()» eso es un método.
        if escrita and re.search(rf'(?<![.\w]){re.escape(escrita)}\b(?!\s*[(.])', declaracion):
            return '.'.join([escrita, *filter(None, detras.split('__'))])
    return None


def nombre_de_funcion(nombre, yo=None):
    """
    «mira::Punto::nuevo» → «Punto::nuevo». De lo que hay en un impl de un trait, la depuración no dice para qué
    tipo es: lo dice `self`, si lo recibe.
    """
    _, _, resto = nombre.partition('::')
    if resto == '':
        return nombre
    resto = re.sub(r'<.*>', lambda dentro: acortar(dentro.group(0)), resto)
    # Los módulos, hasta la primera mayúscula o el nombre de la función.
    resto = re.sub(r'^(?:[a-z_]\w*::)+(?=[A-Z{])', '', resto) if not re.search(r'\{closure#', resto) else resto
    suyo = '' if yo is None else f'{nombre_de_tipo(yo)}::'
    resto = re.sub(r'\{impl#\d+\}(?:<.*?>)?::', suyo, resto)
    return re.sub(r'^(.*)::\{closure#\d+\}(?:<.*>)?$', r'cierre de \1', resto)


# — Los valores ———————————————————————————————————————————————————————————————————————


def es_enum(tipo):
    """Un enum con datos: GDB enseña, detrás del número que dice cuál es, solo la variante que guarda ahora."""
    if tipo.code != STRUCT:
        return False
    campos = tipo.fields()
    return any(campo.name is None and campo.artificial for campo in campos) or (
        len(campos) == 1 and str(campos[0].type) == f'{tipo.name}::{campos[0].name}'
    )


def con_sitio(tipo):
    """Los campos que ocupan algo. PhantomData y el asignador no guardan nada."""
    return [campo for campo in tipo.fields() if hasattr(campo, 'bitpos') and campo.type.sizeof > 0]


def desnudar(valor):
    """Quita lo que solo envuelve: de un NonNull, el puntero; de un UnsafeCell, lo que lleva dentro."""
    while True:
        tipo = valor.type.strip_typedefs()
        nombre = tipo.name or ''
        if tipo.code not in (STRUCT, UNION) or not DE_BIBLIOTECA.match(nombre) or es_enum(tipo) or es_propio(nombre):
            return valor
        campos = con_sitio(tipo)
        if len(campos) != 1:
            return valor
        valor = valor[campos[0]]


def es_propio(nombre):
    return any(forma.match(nombre) for forma in (CADENA, VECTOR, TABLA, TROZO, TEXTO, CON_TABLA, OPACO))


class Parte(NamedTuple):
    nombre: str
    valor: gdb.Value
    tipo: str | None = None
    # Qué campo es para el compilador, que cuenta también los que no ocupan nada. None si es de la biblioteca.
    cual: int | None = None


class Vista:
    """Cómo se enseña un valor: lo que se lee, sus partes y, si reparte un array, cuántos elementos valen."""

    def __init__(self, texto='', partes=(), largo=None, tabla=None, bufer=None):
        self.texto = texto
        self.partes = [Parte(*parte) for parte in partes]
        # Dónde está el bloque del que es dueño, si lo es de alguno.
        self.bufer = bufer
        # (dirección del primero, cuántos están puestos)
        self.largo = largo
        # De un «dyn»: la dirección de su tabla y de qué tipo es el objeto.
        self.tabla = tabla


def sin_apellido(tipo, variante):
    return variante if SIN_APELLIDO.match(tipo.name) else f'{nombre_de_tipo(tipo)}::{variante}'


def mirar(valor, letra, leer):
    """De una estructura, su vista. «letra» es el `char` de C, con el que se enseñan los textos."""
    valor = desnudar(valor)
    tipo = valor.type.strip_typedefs()
    nombre = tipo.name or ''
    if tipo.code not in (STRUCT, UNION):
        return valor, None
    if es_enum(tipo):
        return valor, variante_de(valor, tipo)
    if CADENA.match(nombre):
        return valor, lista_de(valor['vec'], letra, leer)
    if VECTOR.match(nombre):
        return valor, lista_de(valor, None, leer)
    if TEXTO.match(nombre):
        return valor, trozo_de(valor, letra, leer)
    if TROZO.match(nombre):
        return valor, trozo_de(valor, None, leer)
    if TABLA.match(nombre):
        return valor, Vista(cuantos_elementos(valor))
    if CON_TABLA.match(nombre):
        return valor, objeto_de(valor)
    if OPACO.match(nombre):
        return valor, Vista()
    return valor, Vista('', campos_de(valor, tipo))


def campos_de(valor, tipo):
    """
    Los de una tupla se llaman «__0», «__1»… en la depuración, y `.0` y `.1` en el programa. Lo que un cierre guarda de
    `p.nombre` es «_ref__p__nombre» si guarda una referencia, y «p__nombre» si se lo queda.
    """
    en_el_programa = lambda nombre: re.sub(r'^__(?=\d+$)', '', nombre)
    if CIERRE.search(tipo.name or ''):
        en_el_programa = lambda nombre: nombre.removeprefix('_ref__').replace('__', '.')
    return [
        Parte(
            en_el_programa(campo.name or '?'),
            desnudar(valor[campo]),
            PUNTEROS.campo(tipo, campo.name) or nombre_de_tipo(campo.type),
            cual,
        )
        for cual, campo in enumerate(uno for uno in tipo.fields() if hasattr(uno, 'bitpos'))
        if campo.type.sizeof > 0
    ]


def variante_de(valor, tipo):
    campo = next((campo for campo in tipo.fields() if campo.name is not None), None)
    if campo is None:
        return Vista('')
    return Vista(sin_apellido(tipo, campo.name), campos_de(valor[campo], campo.type.strip_typedefs()))


DUENO = re.compile(r'^alloc::(boxed::Box|rc::(Rc|Weak)|sync::(Arc|Weak))<')
DUENO_ESCRITO = re.compile(r'^(Box|Rc|Arc|Weak)<')


def es_dueno(tipo):
    """Si al destruirlo se libera el bloque al que apunta, o se cuenta uno menos."""
    return DUENO.match(tipo.strip_typedefs().name or '') is not None


def como_letras(puntero, letra):
    """El mismo puntero, en el mismo sitio, visto como el principio de un texto."""
    return puntero.address.cast(letra.pointer().pointer()).dereference()


def escribir_texto(direccion, largo, leer):
    if not 0 <= largo <= LETRAS_DE_UN_TEXTO:
        return ''
    try:
        return json.dumps(leer(direccion, largo).decode('utf-8', 'replace') if largo else '', ensure_ascii=False)
    except gdb.MemoryError:
        return ''


def lista_de(vector, letra, leer):
    """Vec y String son lo mismo por dentro: dónde está el búfer, cuántos caben y cuántos hay."""
    bufer = desnudar(vector['buf'])
    puntero, caben = desnudar(bufer['ptr']), desnudar(bufer['cap'])
    if letra is None:
        # El búfer va sin tipo; el de los elementos lo dice el Vec.
        elemento = vector.type.strip_typedefs().template_argument(0)
        puntero = puntero.address.cast(elemento.pointer().pointer()).dereference()
    hay = int(vector['len'])
    texto = '' if letra is None else escribir_texto(int(puntero), hay, leer)
    visto = puntero if letra is None else como_letras(puntero, letra)
    escrito = '*mut u8' if letra is not None else f'*mut {nombre_de_tipo(elemento)}'
    return Vista(
        texto,
        [('ptr', visto, escrito), ('cap', caben, 'usize'), ('len', vector['len'], None)],
        (int(puntero), hay),
        bufer=int(puntero),
    )


def trozo_de(trozo, letra, leer):
    """&str y &[T]: dónde empieza y cuántos son."""
    puntero, hay = trozo['data_ptr'], int(trozo['length'])
    texto = '' if letra is None else escribir_texto(int(puntero), hay, leer)
    visto = puntero if letra is None else como_letras(puntero, letra)
    # rustc no le pone nombre a este puntero, y GDB escribe `*mut` a todos.
    solo_lee = re.match(r'&(?!mut )', trozo.type.strip_typedefs().name or '') is not None
    escrito = re.sub(r'^\*mut ', '*const ' if solo_lee else '*mut ', nombre_de_tipo(puntero.type))
    return Vista(
        texto,
        [('ptr', visto, escrito), ('len', trozo['length'], None)],
        (int(puntero), hay),
        bufer=int(puntero) if es_dueno(trozo.type) else None,
    )


def objeto_de(valor):
    """&dyn Trait y Box<dyn Trait>: el objeto y la tabla de sus funciones. GDB sabe de qué tipo es por la tabla."""
    puntero, tabla = valor['pointer'], valor['vtable']
    rasgo = re.search(r'dyn (.+?)(?:, alloc::alloc::Global)?[>)]*$', valor.type.name)
    try:
        gdb.set_convenience_variable('estratos_dyn', valor)
        concreto = gdb.parse_and_eval('*$estratos_dyn').type
        visto = puntero.address.cast(concreto.pointer().pointer()).dereference()
        de = f'tabla de {nombre_de_tipo(concreto)} para {acortar(rasgo.group(1)) if rasgo else "dyn"}'
    except gdb.error:
        visto, de = puntero, None
    return Vista(
        '',
        [('pointer', visto, nombre_de_tipo(puntero.type))],
        tabla=(tabla, de),
        bufer=int(puntero) if es_dueno(valor.type) else None,
    )


def cuantos_elementos(valor):
    """El orden dentro de un HashMap depende de un número al azar, así que solo se dice cuántos hay."""
    while True:
        campos = {campo.name: campo for campo in con_sitio(valor.type.strip_typedefs())}
        if 'items' in campos:
            hay = int(valor['items'])
            return f'{hay} elemento{"" if hay == 1 else "s"}'
        siguiente = campos.get('base') or campos.get('map') or campos.get('table')
        if siguiente is None:
            return ''
        valor = valor[siguiente]


CONSUMIDO = re.compile(r'^alloc::vec::into_iter::IntoIter<')


def lo_que_queda(valor):
    """
    De un Vec que se está recorriendo con `for`: dónde está su bloque, cuántos elementos ha entregado ya y hasta
    cuál hay. None si no es eso, o si sus elementos no ocupan nada.
    """
    tipo = valor.type.strip_typedefs()
    if not CONSUMIDO.match(tipo.name or ''):
        return None
    mide = tipo.template_argument(0).sizeof
    if mide == 0:
        return None
    bloque, sigue, acaba = (int(desnudar(valor[campo])) for campo in ('buf', 'ptr', 'end'))
    return bloque, (sigue - bloque) // mide, (acaba - bloque) // mide


CON_BARRA = {0: r'\0', 9: r'\t', 10: r'\n', 13: r'\r', 39: r"\'", 92: r'\\'}


def escribir_decimal(numero, simple):
    """Con las cifras justas para que no se confunda con otro, como los escribe `{:?}`."""
    if numero != numero:
        return 'NaN'
    if numero in (float('inf'), float('-inf')):
        return 'inf' if numero > 0 else '-inf'
    if simple:
        cortos = (float(f'{numero:.{cifras}g}') for cifras in range(1, 10))
        numero = next(corto for corto in cortos if struct.pack('<f', corto) == struct.pack('<f', numero))
    return repr(numero)


def escribir(valor, tipo):
    """Un número con decimales, un carácter, un bool o una variante sin datos."""
    if tipo.code == gdb.TYPE_CODE_FLT and tipo.sizeof in (4, 8):
        return escribir_decimal(float(valor), tipo.sizeof == 4)
    if tipo.code == gdb.TYPE_CODE_CHAR:
        numero = int(valor)
        if numero in CON_BARRA:
            return f"'{CON_BARRA[numero]}'"
        return f"'{chr(numero)}'" if numero < 0x110000 and chr(numero).isprintable() else f'{numero:#x}'
    if tipo.code == ENUM:
        return '::'.join(str(valor).split('::')[-2:])
    return None


def se_sabe_lo_que_devuelve(tipo):
    """
    GDB supone que una función devuelve como las de C. Rust hace lo mismo con lo que cabe en un registro, con
    los trozos y con lo que pasa de 16 bytes, y no con lo demás.
    """
    limpio = tipo.strip_typedefs()
    nombre = limpio.name or ''
    if limpio.code not in (STRUCT, UNION, gdb.TYPE_CODE_ARRAY):
        return limpio.sizeof <= 8
    return limpio.sizeof > 16 or TEXTO.match(nombre) is not None or TROZO.match(nombre) is not None
