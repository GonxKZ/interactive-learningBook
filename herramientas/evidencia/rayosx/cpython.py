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
NOMBRES = [nodo for nodo in ast.walk(ARBOL) if isinstance(nodo, ast.Name)]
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


def la_otra(sitio, nombre, clase):
    """
    El segundo nombre de una instrucción que junta dos, como LOAD_FAST_LOAD_FAST: de él no dice el sitio. Es el
    siguiente de su línea y, si no hay ninguno, el único que haya en la misma sentencia.
    """
    suyos = [sitio_de(nodo) for nodo in NOMBRES if nodo.id == nombre and isinstance(nodo.ctx, clase)]
    detras = sorted(uno for uno in suyos if uno[0] == sitio[0] and uno[:2] >= sitio[2:])
    if detras:
        return detras[0]
    fuera = [
        suyo for suyo, nodos in NODOS.items()
        if contiene(suyo, sitio) and any(isinstance(nodo, ast.stmt) and not isinstance(nodo, ABREN_BLOQUE) for nodo in nodos)
    ]
    dentro = [uno for uno in suyos if fuera and contiene(fuera[0], uno) and uno != sitio]
    return dentro[0] if len(dentro) == 1 else None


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
        return en_lambda or el_que_cuadra(sitio, ast.Return) is not None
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
        if nombre.startswith('POP_JUMP_IF_') or nombre == 'NOT_TAKEN':
            # Salta según lo que ha dejado la anterior, y CPython no siempre le da el mismo sitio.
            todos.append(todos[-1] if todos else [])
            continue
        if sitio is None or not sale_de(instruccion, sitio, en_lambda):
            todos.append([])
            # Lo que se carga solo para guardarlo ahí tampoco sale de ninguna parte.
            if nombre.startswith('STORE_') and len(todos) > 1 and instrucciones[len(todos) - 2].opname.startswith('LOAD_'):
                todos[-2] = []
            continue
        bloque = el_que_cuadra(sitio, *ABREN_BLOQUE)
        suyos = [sitio if bloque is None else cabecera(bloque)]
        junta = re.fullmatch(r'(LOAD|STORE)_FAST(?:_BORROW)?_(LOAD|STORE)_FAST(?:_BORROW)?', nombre)
        if junta is not None:
            otra = la_otra(sitio, instruccion.argval[1], ast.Load if junta[2] == 'LOAD' else ast.Store)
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
