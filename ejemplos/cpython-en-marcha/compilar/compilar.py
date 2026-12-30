"""Lo que queda en cada etapa al compilar `mitad.py` tal como está y con dieciséis cambios."""
import ast
import dis
import io
import json
import symtable
import tokenize
import traceback

from _testinternalcapi import compiler_codegen

COMO_ESTA = """\
def mitad(x):
    if x > 2 * 3:
        return x / 2
    return 0
"""


def con(linea):
    return COMO_ESTA.replace("if x > 2 * 3:", linea)


PROGRAMAS = {
    "como está": COMO_ESTA,
    "sin una comilla": con("if x > '2 * 3:"),
    "sin los dos puntos": con("if x > 2 * 3"),
    "sin sangrar": COMO_ESTA.replace("        return", "    return"),
    "a medio sangrar": COMO_ESTA.replace("    return 0", "  return 0"),
    "con un comentario": COMO_ESTA.replace("    if", "    # más de seis\n    if"),
    "con paréntesis de más": con("if x > (2 * 3):"),
    "con paréntesis": con("if (x > 2) * 3:"),
    "con un 6": con("if x > 6:"),
    "con un 4": con("if x > 2 * 4:"),
    "con otro nombre": con("if y > 2 * 3:"),
    "entre cero": con("if x > 2 / 0:"),
    "cien por tres": con("if x > 100 * 3:"),
    "la x delante": con("if x * 2 * 3:"),
    "la x detrás": con("if 2 * 3 * x:"),
    "sin el último return": COMO_ESTA.replace("    return 0\n", ""),
    "con un cero": con("if 0:"),
}
SIGNOS = {ast.Gt: ">", ast.Mult: "*", ast.Div: "/"}


def piezas(texto):
    """Las que se pueden cortar, cada una con su línea y sus columnas."""
    hechas = []
    try:
        for una in tokenize.generate_tokens(io.StringIO(texto).readline):
            if una.type not in (tokenize.COMMENT, tokenize.NL):
                hechas.append([tokenize.tok_name[una.type], una.string, *una.start, una.end[1]])
    except (tokenize.TokenError, IndentationError):
        pass
    return hechas


def arbol(nodo):
    """Lo que pone en un nodo, dónde está en el archivo y lo que cuelga de él."""
    match nodo:
        case ast.FunctionDef(name=nombre, body=cuerpo):
            pone, hijos = f"def {nombre}", cuerpo
        case ast.If(test=condicion, body=cuerpo):
            pone, hijos = "if", [condicion, *cuerpo]
        case ast.Return(value=valor):
            pone, hijos = "return", [valor]
        case ast.Compare(left=izquierda, ops=[signo], comparators=[derecha]):
            pone, hijos = SIGNOS[type(signo)], [izquierda, derecha]
        case ast.BinOp(left=izquierda, op=signo, right=derecha):
            pone, hijos = SIGNOS[type(signo)], [izquierda, derecha]
        case ast.Name(id=nombre):
            pone, hijos = nombre, []
        case ast.Constant(value=valor):
            pone, hijos = repr(valor), []
    return [pone, nodo.lineno, nodo.col_offset, nodo.end_col_offset, *map(arbol, hijos)]


def compilar(texto):
    hecho = {"texto": texto.splitlines(), "piezas": piezas(texto)}
    try:
        raiz = ast.parse(texto, "mitad.py")
    except SyntaxError as fallo:
        return hecho | {"error": traceback.format_exception_only(fallo)[-1].strip()}
    nombres = symtable.symtable(texto, "mitad.py", "exec").lookup("mitad").get_namespace()
    archivo, _ = compiler_codegen(raiz, "mitad.py", 0, 0)
    [secuencia] = archivo.get_nested()
    compilado = compile(texto, "mitad.py", "exec")
    codigo = next(una for una in compilado.co_consts if hasattr(una, "co_code"))
    instrucciones = []
    for una in dis.get_instructions(codigo):
        sitio = una.positions
        huecos = sum(cuantos for _, cuantos, _ in una.cache_info or ())
        dos_bytes = codigo.co_code[una.offset : una.offset + 2].hex()
        instrucciones.append(
            [una.opname, una.argrepr, dos_bytes, huecos, sitio.lineno, sitio.col_offset, sitio.end_col_offset]
        )
    return hecho | {
        "arbol": arbol(raiz.body[0]),
        "nombres": {uno.get_name(): "suya" if uno.is_local() else "de fuera" for uno in nombres.get_symbols()},
        "secuencia": [
            [dis.opname[orden], dato, linea, de, a]
            for orden, dato, linea, _, de, a in secuencia.get_instructions()
        ],
        "bytecode": instrucciones,
        "constantes": [repr(una) for una in codigo.co_consts],
        "variables": codigo.co_varnames,
        "de fuera": codigo.co_names,
        "pila": codigo.co_stacksize,
        "bytes": len(codigo.co_code),
        "lineas": codigo.co_linetable.hex(),
    }


for nombre, texto in PROGRAMAS.items():
    print(json.dumps({"programa": nombre} | compilar(texto), ensure_ascii=False))
