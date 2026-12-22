"""
Lo que hay que saber de Rust para seguirlo con GDB: cómo se llaman las cosas en el código y en la información
de depuración, qué campos de la biblioteca dicen algo, y qué guarda ahora un enum.

No anota nada: de cada valor dice cómo enseñarlo, y `observar_gdb.py` hace el resto.
"""

import json
import re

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
    return acortar(tipo.name or str(tipo))


def acortar(escrito):
    return CIERRE.sub('cierre', MODULOS.sub('', POR_OMISION.sub('', escrito)))


class Punteros:
    """
    `&T`, `&mut T`, `Box<T>` y `*mut T` son la misma dirección para el procesador. En qué se distinguen está en el
    nombre que rustc les pone en la información de depuración, y GDB lo tira. Aquí se recupera, leyéndolo de la
    salida de readelf: de cada variable y de cada campo que es un puntero, cómo se llama su tipo.
    """

    def __init__(self, listado):
        self.de = {}
        nombres, usos, encima = {}, [], []
        etiqueta = None
        for linea in listado.split('\n'):
            entrada = ENTRADA.match(linea)
            if entrada is not None:
                nivel, sitio, etiqueta = int(entrada['nivel']), int(entrada['sitio'], 16), entrada['etiqueta']
                del encima[nivel:]
                encima.extend([None] * (nivel - len(encima)))
                encima.append({'etiqueta': etiqueta, 'sitio': sitio, 'nombre': None, 'linea': None, 'tipo': None})
                if etiqueta in ('member', 'variable', 'formal_parameter'):
                    duenos = [una for una in encima[1:-1] if una is not None and una['etiqueta'] in CON_NOMBRE]
                    usos.append((duenos, encima[-1]))
                elif etiqueta == 'pointer_type':
                    nombres[sitio] = encima[-1]
                continue
            atributo = ATRIBUTO.match(linea)
            if atributo is None or not encima or encima[-1] is None:
                continue
            clase, valor = atributo['clase'], atributo['valor']
            if clase == 'name':
                encima[-1]['nombre'] = re.sub(r'^\(.*?\): ', '', valor).strip()
            elif clase == 'decl_line':
                encima[-1]['linea'] = int(valor)
            elif clase == 'type':
                encima[-1]['tipo'] = int(valor.strip('<> \t'), 16)
        for duenos, uso in usos:
            puntero = nombres.get(uso['tipo'])
            if puntero is None or puntero['nombre'] is None:
                continue
            donde = '::'.join(uno['nombre'] or '?' for uno in duenos) if uso['etiqueta'] == 'member' else uso['linea']
            self.de[donde, uso['nombre']] = acortar(puntero['nombre'])

    def campo(self, tipo, nombre):
        return self.de.get((tipo.name, nombre))

    def variable(self, simbolo):
        return self.de.get((simbolo.line, simbolo.name))


ENTRADA = re.compile(r'\s*<(?P<nivel>[0-9a-f]+)><(?P<sitio>[0-9a-f]+)>: Abbrev Number: \d+ \(DW_TAG_(?P<etiqueta>\w+)\)')
ATRIBUTO = re.compile(r'\s*<[0-9a-f]+>\s+DW_AT_(?P<clase>\w+)\s*: (?P<valor>.*)')
CON_NOMBRE = ('namespace', 'structure_type', 'union_type')
PUNTEROS = Punteros('')


def nombre_de_funcion(nombre, yo=None):
    """
    «mira::Punto::nuevo» → «Punto::nuevo». De lo que hay en un impl de un trait, la depuración no dice para qué
    tipo es: lo dice `self`, si lo recibe.
    """
    _, _, resto = nombre.partition('::')
    if resto == '':
        return nombre
    resto = re.sub(r'<.*>', lambda dentro: MODULOS.sub('', dentro.group(0)), resto)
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


class Vista:
    """Cómo se enseña un valor: lo que se lee, sus partes y, si reparte un array, cuántos elementos valen."""

    def __init__(self, texto='', partes=(), largo=None, tabla=None):
        self.texto = texto
        # (nombre, valor, tipo escrito)
        self.partes = list(partes)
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
    """Los de una tupla se llaman «__0», «__1»… en la depuración, y `.0` y `.1` en el programa."""
    return [
        (re.sub(r'^__(?=\d+$)', '', campo.name or '?'), desnudar(valor[campo]), PUNTEROS.campo(tipo, campo.name))
        for campo in con_sitio(tipo)
    ]


def variante_de(valor, tipo):
    campo = next((campo for campo in tipo.fields() if campo.name is not None), None)
    if campo is None:
        return Vista('')
    return Vista(sin_apellido(tipo, campo.name), campos_de(valor[campo], campo.type.strip_typedefs()))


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
    return Vista(texto, [('ptr', visto, escrito), ('cap', caben, 'usize'), ('len', vector['len'], None)], (int(puntero), hay))


def trozo_de(trozo, letra, leer):
    """&str y &[T]: dónde empieza y cuántos son."""
    puntero, hay = trozo['data_ptr'], int(trozo['length'])
    texto = '' if letra is None else escribir_texto(int(puntero), hay, leer)
    visto = puntero if letra is None else como_letras(puntero, letra)
    return Vista(texto, [('ptr', visto, nombre_de_tipo(puntero.type)), ('len', trozo['length'], None)], (int(puntero), hay))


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
    return Vista('', [('pointer', visto, nombre_de_tipo(puntero.type))], None, (tabla, de))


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


def escribir(valor, tipo):
    """Un número, un carácter, un bool o una variante sin datos."""
    if tipo.code == gdb.TYPE_CODE_CHAR:
        numero = int(valor)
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
