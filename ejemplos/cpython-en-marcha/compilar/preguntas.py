"""Lo que se cuenta al lado de cada pieza y no sale en las etapas, probado caso a caso."""
import dis
import io
import pathlib
import subprocess
import sys
import tempfile
import tokenize
import traceback

COMO_ESTA = """\
def mitad(x):
    if x > 2 * 3:
        return x / 2
    return 0
"""


def funcion(texto):
    """La última que se hace al ejecutar ese texto."""
    sitio = {}
    exec(compile(texto, "mitad.py", "exec"), sitio)
    return [una for una in sitio.values() if callable(una)][-1]


def instrucciones(codigo):
    return [f"{una.opname} {una.argrepr}".strip() for una in dis.get_instructions(codigo)]


def piezas(texto):
    return [una.string for una in tokenize.generate_tokens(io.StringIO(texto).readline)]


def fallo(hacer):
    try:
        hacer()
    except Exception as ese:
        return f"{type(ese).__name__}: {ese}"


mitad = funcion(COMO_ESTA)
bytes_de_mitad = mitad.__code__.co_code

print("[el texto]")
vacio = compile("", "mitad.py", "exec")
print("un archivo vacío:", instrucciones(vacio), len(vacio.co_code), "bytes")
print("24 * 60 * 60:", instrucciones(funcion("def dia():\n    return 24 * 60 * 60\n")))
print("x>2*3 da las mismas piezas:", piezas("x>2*3\n") == piezas("x > 2 * 3\n"))
print("x>=2 y returnx:", piezas("x>=2\n")[:3], piezas("returnx\n")[:1])
print("3 > if:", piezas("3 > if\n")[:3])
for ancho in (1, 2, 8):
    otro = COMO_ESTA.replace("    ", " " * ancho)
    print(f"con {ancho} por nivel, los mismos bytes:", funcion(otro).__code__.co_code == bytes_de_mitad)
print(fallo(lambda: funcion("def f():\n\tif 1:\n        return 1\n")))

print("[los nombres]")
print(fallo(lambda: funcion("total = 0\ndef suma(n):\n    total = total + n\n    return total\n")(1)))
largo = funcion(COMO_ESTA.replace("x", "distancia_recorrida_en_metros")).__code__
print("con un nombre largo, los mismos bytes:", largo.co_code == bytes_de_mitad, largo.co_varnames)
sobra = funcion("def f(x):\n    sobra = x\n    return x\n").__code__
print("una que no se lee:", sobra.co_varnames, instrucciones(sobra)[1:3])
con_limite = funcion("LIMITE = 6\n" + COMO_ESTA.replace("2 * 3", "LIMITE")).__code__
print("LIMITE:", instrucciones(con_limite)[2], con_limite.co_names)
print("p.x:", funcion("def f(p):\n    return p.x\n").__code__.co_names)
print("print:", funcion("def f():\n    print(1)\n").__code__.co_names)

print("[las cuentas]")
print("0.1 * 3 * 5 da", 0.1 * 3 * 5, "y 0.1 * 15 da", 0.1 * 15)
for veces in (4096, 4097):
    repetida = funcion(f"def raya():\n    return '=' * {veces}\n").__code__
    print(f"'=' * {veces}, hecha al compilar:", "BINARY_OP *" not in instrucciones(repetida))
print("con un -6:", instrucciones(funcion(COMO_ESTA.replace("2 * 3", "-6")))[2])
sin_salida = funcion("def f(x):\n    if x > 6 and x < 3:\n        return x / 2\n    return 0\n")
print("x > 6 and x < 3 se queda:", "BINARY_OP /" in instrucciones(sin_salida))
con_false, con_cero = (funcion(COMO_ESTA.replace("x > 2 * 3", una)).__code__ for una in ("False", "0"))
print("if False y if 0, los mismos bytes:", con_false.co_code == con_cero.co_code)

print("[la respuesta]")
print("de 6, de 6.5 y de 8:", mitad(6), mitad(6.5), mitad(8))
entera = funcion(COMO_ESTA.replace("x / 2", "x // 2")).__code__.co_code
print("con //:", [f"{a:02x} {b:02x}" for a, b in zip(bytes_de_mitad, entera) if a != b])
print(fallo(lambda: funcion(COMO_ESTA.replace("    return 0\n", ""))(5) + 1))
varias = funcion("def f(di):\n    di('hola')\n    di('hola')\n    di(1.5)\n    di(300)\n    di(None)\n")
print("constantes:", varias.__code__.co_consts)
vaciada = funcion(COMO_ESTA)
vaciada.__code__ = vaciada.__code__.replace(co_consts=())
print("con la lista vacía, mitad(7) da", vaciada(7))

print("[el hueco del salto]")
otra = funcion(COMO_ESTA)
salto = next(una for una in dis.get_instructions(otra) if una.opname == "POP_JUMP_IF_FALSE").offset
for valor in (7, 5, 7, 7):
    otra(valor)
hueco = otra.__code__._co_code_adaptive[salto + 2 : salto + 4]
print("después de llamarla con 7, 5, 7 y 7:", f"{int.from_bytes(hueco, sys.byteorder):016b}")

print("[dos divisiones en un renglón]")
renglon = "a / b + c / d"
try:
    eval(compile(renglon, "cuenta.py", "eval"), {"a": 1, "b": 1, "c": 1, "d": 0})
except ZeroDivisionError as ese:
    marco = traceback.TracebackException.from_exception(ese).stack[-1]
    print(f"{renglon} con la d a cero, se subraya", renglon[marco.colno : marco.end_colno])

print("[sin el archivo]")
with tempfile.TemporaryDirectory() as carpeta:
    texto = pathlib.Path(carpeta) / "mitad.py"
    texto.write_text(COMO_ESTA)

    def llamarla_con_un_texto():
        orden = [sys.executable, "-c", "import mitad; mitad.mitad('a')"]
        mensaje = subprocess.run(orden, capture_output=True, text=True, cwd=carpeta).stderr
        print(mensaje[mensaje.rindex('  File "') :].replace(f"{carpeta}/", "").rstrip())

    llamarla_con_un_texto()
    [guardado] = (texto.parent / "__pycache__").iterdir()
    guardado.rename(texto.with_suffix(".pyc"))
    texto.unlink()
    print("ya no está mitad.py:")
    llamarla_con_un_texto()
