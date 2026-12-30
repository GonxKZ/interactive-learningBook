"""
El bytecode de un archivo de Python, como lo escribe «python3 -m dis», y de qué código sale cada instrucción.

    cpython.py <archivo.py> <salida.json>

CPython apunta de cada instrucción dónde empieza y dónde acaba su código. Pero cuando una no sale de ninguna parte
—el «return» que nadie ha escrito, el salto que cierra un bucle, lo que hay que limpiar al salir de un «except»— le
copia el sitio de la anterior. Aquí se compara cada instrucción con el árbol del programa, y la que no puede salir de
donde dice se queda sin origen.
"""

import ast
import contextlib
import dis
import io
import json
import re
import sys
import tokenize

ARCHIVO, SALIDA = sys.argv[1:]
with open(ARCHIVO, 'rb') as _archivo:
    FUENTE = _archivo.read()
ARBOL = ast.parse(FUENTE)

# Un sitio es (línea, columna, línea final, columna final): las líneas, desde 1; las columnas, en bytes y desde 0.

ABREN_BLOQUE = (
    ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef, ast.ExceptHandler, ast.For, ast.AsyncFor, ast.While, ast.If,
    ast.With, ast.AsyncWith, ast.Try, ast.TryStar, ast.Match,
)
#: Las que nunca salen de una expresión, aunque lleven el sitio de alguna.
DE_NADIE = {
    'RESUME', 'NOP', 'POP_EXCEPT', 'PUSH_EXC_INFO', 'RERAISE', 'MAKE_CELL', 'COPY_FREE_VARS', 'RETURN_GENERATOR',
}
SALTAN_SIEMPRE = {'JUMP_FORWARD', 'JUMP_BACKWARD', 'JUMP_BACKWARD_NO_INTERRUPT'}


def sitio_de(nodo):
    if getattr(nodo, 'lineno', None) is None:
        return None
    return nodo.lineno, nodo.col_offset, nodo.end_lineno, nodo.end_col_offset


def contiene(fuera, dentro):
    return fuera[:2] <= dentro[:2] and dentro[2:] <= fuera[2:]


NODOS = {}
for _nodo in ast.walk(ARBOL):
    if sitio_de(_nodo) is not None:
        NODOS.setdefault(sitio_de(_nodo), []).append(_nodo)
#: De un «return», dónde está lo que devuelve: a veces CPython apunta eso y no la sentencia.
DEVUELVEN = {sitio_de(nodo.value): sitio_de(nodo) for nodo in ast.walk(ARBOL) if isinstance(nodo, ast.Return) and nodo.value is not None}
FICHAS = [ficha for ficha in tokenize.tokenize(io.BytesIO(FUENTE).readline)]
LINEAS = FUENTE.decode('utf-8-sig').split('\n')


def en_bytes(linea, columna):
    return len(LINEAS[linea - 1][:columna].encode())


def cabecera(nodo):
    """De algo que abre un bloque, lo que hay hasta sus dos puntos."""
    linea, columna, *_ = sitio_de(nodo)
    profundidad, lambdas, ultima = 0, [], None
    for ficha in FICHAS:
        if ficha.type in (tokenize.ENCODING, tokenize.COMMENT, tokenize.NL):
            continue
        if (ficha.start[0], en_bytes(*ficha.start) if ficha.start[0] <= len(LINEAS) else 0) < (linea, columna):
            continue
        if ficha.string in ('(', '[', '{'):
            profundidad += 1
        elif ficha.string in (')', ']', '}'):
            profundidad -= 1
        elif ficha.string == 'lambda':
            lambdas.append(profundidad)
        elif ficha.string == ':' and lambdas and lambdas[-1] == profundidad:
            lambdas.pop()
        elif ficha.string == ':' and profundidad == 0:
            break
        ultima = ficha
    return linea, columna, ultima.end[0], en_bytes(*ultima.end)


def el_que_cuadra(sitio, *clases):
    return next((nodo for nodo in NODOS.get(sitio, []) if isinstance(nodo, clases)), None)


def escribe(sitio, nombre):
    """Si en ese sitio se le da valor a un nombre, o se quita."""
    for nodos in (nodos for suyo, nodos in NODOS.items() if contiene(sitio, suyo)):
        for nodo in nodos:
            if isinstance(nodo, ast.Name) and nodo.id == nombre and not isinstance(nodo.ctx, ast.Load):
                return True
            if isinstance(nodo, ast.alias) and (nodo.asname or nodo.name.split('.')[0]) == nombre:
                return True
            if isinstance(nodo, (ast.MatchAs, ast.MatchStar)) and nodo.name == nombre:
                return True
            if isinstance(nodo, ast.MatchMapping) and nodo.rest == nombre:
                return True
    return any(getattr(nodo, 'name', None) == nombre for nodo in NODOS.get(sitio, []) if isinstance(nodo, ABREN_BLOQUE))


class EnOrden(ast.NodeVisitor):
    """
    Qué nombres se leen y se escriben, en el orden en que lo hace CPython, que no es el de lo escrito: «x > 3 for x in v»
    da valor a «x» y después la lee. Cada función y cada generador, en su lista.
    """

    def __init__(self, arbol):
        self.listas = [[]]
        self.ahora = self.listas[0]
        self.visit(arbol)

    def apuntar(self, hace, nombre, nodo):
        self.ahora.append((hace, nombre, sitio_de(nodo)))

    def todos(self, *nodos):
        for nodo in nodos:
            if isinstance(nodo, list):
                self.todos(*nodo)
            elif nodo is not None:
                self.visit(nodo)

    def aparte(self, *nodos):
        de_fuera, self.ahora = self.ahora, []
        self.listas.append(self.ahora)
        self.todos(*nodos)
        self.ahora = de_fuera

    def visit_Name(self, nodo):
        self.apuntar({ast.Load: 'LOAD', ast.Store: 'STORE', ast.Del: 'DELETE'}[type(nodo.ctx)], nodo.id, nodo)

    def visit_Assign(self, nodo):
        self.todos(nodo.value, nodo.targets)

    def visit_NamedExpr(self, nodo):
        self.todos(nodo.value, nodo.target)

    def visit_AnnAssign(self, nodo):
        if nodo.value is not None:
            self.todos(nodo.value, nodo.target)

    def visit_AugAssign(self, nodo):
        if not isinstance(nodo.target, ast.Name):
            self.todos(nodo.target, nodo.value)
            return
        self.apuntar('LOAD', nodo.target.id, nodo.target)
        self.todos(nodo.value, nodo.target)

    def visit_For(self, nodo):
        self.todos(nodo.iter, nodo.target, nodo.body, nodo.orelse)

    visit_AsyncFor = visit_For

    def visit_Dict(self, nodo):
        self.todos(*(uno for par in zip(nodo.keys, nodo.values) for uno in par))

    def recorrer(self, nodo, *da):
        primero, *demas = nodo.generators
        self.visit(primero.iter)
        dentro = [primero.target, primero.ifs, *(uno for otro in demas for uno in (otro.iter, otro.target, otro.ifs)), *da]
        # Desde CPython 3.12, solo un generador es una función aparte.
        (self.aparte if isinstance(nodo, ast.GeneratorExp) else self.todos)(*dentro)

    def visit_ListComp(self, nodo):
        self.recorrer(nodo, nodo.elt)

    visit_SetComp = visit_GeneratorExp = visit_ListComp

    def visit_DictComp(self, nodo):
        self.recorrer(nodo, nodo.key, nodo.value)

    def visit_FunctionDef(self, nodo):
        self.todos(nodo.decorator_list, nodo.args.defaults, nodo.args.kw_defaults)
        self.aparte(nodo.body)
        self.apuntar('STORE', nodo.name, nodo)

    visit_AsyncFunctionDef = visit_FunctionDef

    def visit_Lambda(self, nodo):
        self.todos(nodo.args.defaults, nodo.args.kw_defaults)
        self.aparte(nodo.body)

    def visit_ClassDef(self, nodo):
        self.todos(nodo.decorator_list, nodo.bases, nodo.keywords)
        self.aparte(nodo.body)
        self.apuntar('STORE', nodo.name, nodo)

    def visit_ExceptHandler(self, nodo):
        self.todos(nodo.type)
        if nodo.name is not None:
            self.apuntar('STORE', nodo.name, nodo)
        self.todos(nodo.body)

    def visit_alias(self, nodo):
        self.apuntar('STORE', nodo.asname or nodo.name.split('.')[0], nodo)


EN_ORDEN = EnOrden(ARBOL).listas


def la_otra(sitio, juntas, nombres):
    """
    El segundo nombre de una instrucción que junta dos, como LOAD_FAST_LOAD_FAST: de él no dice el sitio. Es el que se
    usa a continuación. A veces CPython cambia el orden, como en «a, b = b, a»: entonces vale el único que haya en la
    misma sentencia, y si hay varios no se sabe.
    """
    primero, segundo = zip(juntas, nombres)
    for lista in EN_ORDEN:
        for uno, siguiente in zip(lista, lista[1:]):
            if uno == (*primero, sitio) and siguiente[:2] == segundo:
                return siguiente[2]
    sentencias = [
        suyo for suyo, nodos in NODOS.items()
        if contiene(suyo, sitio) and any(isinstance(nodo, ast.stmt) and not isinstance(nodo, ABREN_BLOQUE) for nodo in nodos)
    ]
    dentro = {
        suyo for lista in EN_ORDEN for *que, suyo in lista
        if tuple(que) == segundo and suyo != sitio and sentencias and contiene(sentencias[0], suyo)
    }
    return dentro.pop() if len(dentro) == 1 else None


def lo_que_dice(instruccion):
    """El sitio que apunta CPython, o None si no dice ninguno."""
    donde = instruccion.positions
    if donde is None or None in (donde.lineno, donde.end_lineno, donde.col_offset, donde.end_col_offset):
        return None
    sitio = donde.lineno, donde.col_offset, donde.end_lineno, donde.end_col_offset
    return None if sitio[:2] == sitio[2:] else sitio


def sale_de(instruccion, sitio, en_lambda):
    """Si una instrucción puede salir del sitio que dice CPython."""
    nombre = instruccion.opname
    if nombre in DE_NADIE:
        return nombre == 'NOP' and el_que_cuadra(sitio, ast.Pass, ast.Try, ast.TryStar) is not None
    if nombre in SALTAN_SIEMPRE:
        return el_que_cuadra(sitio, ast.Continue, ast.Break) is not None
    if nombre == 'RETURN_VALUE':
        return en_lambda or sitio in DEVUELVEN or el_que_cuadra(sitio, ast.Return) is not None
    if nombre == 'POP_TOP':
        return el_que_cuadra(sitio, ast.Expr) is not None
    if nombre == 'LOAD_CONST' and instruccion.argval is None:
        vacios = [nodo for nodo in NODOS.get(sitio, []) if getattr(nodo, 'value', ...) is None]
        return bool(vacios) or el_que_cuadra(sitio, ast.Import, ast.ImportFrom) is not None
    if nombre.startswith(('STORE_', 'DELETE_')) and nombre not in ('STORE_SUBSCR', 'STORE_SLICE', 'DELETE_SUBSCR'):
        if nombre in ('STORE_ATTR', 'DELETE_ATTR'):
            return True
        suyo = instruccion.argval[0] if isinstance(instruccion.argval, tuple) else instruccion.argval
        return escribe(sitio, suyo)
    return True


def origenes_de(instrucciones, en_lambda):
    """De cada instrucción, los sitios de los que sale."""
    todos = []
    for instruccion in instrucciones:
        nombre, sitio = instruccion.opname, lo_que_dice(instruccion)
        if nombre in ('POP_JUMP_IF_TRUE', 'POP_JUMP_IF_FALSE', 'NOT_TAKEN'):
            # Salta según lo que ha dejado la anterior, y CPython no siempre le da el mismo sitio. En cambio,
            # POP_JUMP_IF_NONE es la que compara.
            todos.append(todos[-1] if todos else [])
            continue
        if sitio is None or not sale_de(instruccion, sitio, en_lambda):
            todos.append([])
            # Lo que se carga solo para guardarlo ahí tampoco sale de ninguna parte.
            if nombre.startswith('STORE_') and len(todos) > 1 and instrucciones[len(todos) - 2].opname.startswith('LOAD_'):
                todos[-2] = []
            continue
        if nombre == 'RETURN_VALUE' and not en_lambda:
            sitio = DEVUELVEN.get(sitio, sitio)
        bloque = el_que_cuadra(sitio, *ABREN_BLOQUE)
        suyos = [sitio if bloque is None else cabecera(bloque)]
        junta = re.fullmatch(r'(LOAD|STORE)_FAST(?:_BORROW)?_(LOAD|STORE)_FAST(?:_BORROW)?', nombre)
        if junta is not None:
            otra = la_otra(sitio, junta.groups(), instruccion.argval)
            suyos += [] if otra is None else [otra]
        todos.append(suyos)
    return todos


def definicion_de(codigo):
    """Lo que ha escrito el autor para que exista un trozo de bytecode."""
    for nodo in ast.walk(ARBOL):
        if isinstance(nodo, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)) and nodo.name == codigo.co_name:
            primera = nodo.decorator_list[0].lineno if nodo.decorator_list else nodo.lineno
            if primera == codigo.co_firstlineno:
                return [cabecera(nodo)]
    if codigo.co_name == '<lambda>':
        suyas = [sitio_de(nodo) for nodo in ast.walk(ARBOL) if isinstance(nodo, ast.Lambda) and nodo.lineno == codigo.co_firstlineno]
        return suyas if len(suyas) == 1 else []
    return []


INSTRUCCION = re.compile(r'\s*(?:\d+|--)?\s+(?:(L\d+):\s+)?([A-Z][A-Z_0-9]+(?:\s.*)?)')
OBJETO = re.compile(r'<code object (.+?) at 0x[0-9a-f]+, file ".*?", line \d+>')


def listar(codigo):
    escrito = io.StringIO()
    with contextlib.redirect_stdout(escrito):
        dis.dis(codigo, depth=0)
    instrucciones = list(dis.get_instructions(codigo))
    origenes = iter(origenes_de(instrucciones, codigo.co_name == '<lambda>'))
    lineas, en_la_tabla = [], False
    for escrita in escrito.getvalue().split('\n'):
        en_la_tabla = en_la_tabla or escrita == 'ExceptionTable:'
        leida = None if en_la_tabla else INSTRUCCION.fullmatch(escrita.rstrip())
        if leida is not None:
            etiqueta = f'{leida[1]}:' if leida[1] else ''
            lineas.append({'texto': f'{etiqueta:<6}{OBJETO.sub(r"<code object \1>", leida[2])}', 'origenes': next(origenes)})
        elif escrita.strip():
            if not en_la_tabla:
                raise SystemExit(f'no se entiende esta línea de «dis»: {escrita}')
            lineas.append({'texto': escrita.rstrip(), 'origenes': []})
    if next(origenes, None) is not None:
        raise SystemExit(f'«dis» no ha escrito todas las instrucciones de {codigo.co_name}')
    return lineas


def recorrer(codigo):
    """Un trozo de bytecode y los que lleva dentro, en el orden en que los escribe «dis»."""
    yield codigo
    for dentro in codigo.co_consts:
        if hasattr(dentro, 'co_code'):
            yield from recorrer(dentro)


TODAS = []
for _codigo in recorrer(compile(FUENTE, ARCHIVO, 'exec', dont_inherit=True)):
    if TODAS:
        TODAS.append({'texto': '', 'origenes': []})
        TODAS.append({'texto': f'Disassembly of <code object {_codigo.co_name}>:', 'origenes': definicion_de(_codigo)})
    TODAS += listar(_codigo)
with open(SALIDA, 'w', encoding='utf-8') as _archivo:
    json.dump(TODAS, _archivo)
