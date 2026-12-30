"""Lo que dice Python cuando algo falla al llamar a `mitad`, y no al compilarla."""
import traceback

COMO_ESTA = """\
def mitad(x):
    if x > 2 * 3:
        return x / 2
    return 0
"""


def llamar(titulo, texto, valor):
    sitio = {}
    exec(compile(texto, "mitad.py", "exec"), sitio)
    print(f"[{titulo}] compilada")
    try:
        print(f"mitad({valor!r}) da {sitio['mitad'](valor)!r}")
    except Exception as fallo:
        marco = traceback.TracebackException.from_exception(fallo).stack[-1]
        print(f"línea {marco.lineno}, de la columna {marco.colno} a la {marco.end_colno}")
        print(f"{type(fallo).__name__}: {fallo}")


llamar("como está", COMO_ESTA, 7)
llamar("como está", COMO_ESTA, 5)
llamar("como está", COMO_ESTA, "a")
llamar("con paréntesis", COMO_ESTA.replace("x > 2 * 3", "(x > 2) * 3"), 5)
llamar("con otro nombre", COMO_ESTA.replace("x > 2", "y > 2"), 7)
llamar("entre cero", COMO_ESTA.replace("2 * 3", "2 / 0"), 7)
llamar("sin el último return", COMO_ESTA.replace("    return 0\n", ""), 5)
