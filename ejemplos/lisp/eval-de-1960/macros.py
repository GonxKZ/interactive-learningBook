"""Una macro es una función que recibe el programa sin evaluar y devuelve otro. `eval` ejecuta lo que ha devuelto."""
import sys
import eval as uno
from lisp import NIL, escribe, lee

macros, cuantos = {}, 0
eval_de_antes = uno.eval_

# region: nuevo
class Nuevo(str):
    """Se escribe como cualquier átomo, y solo es igual a sí mismo."""
    def __eq__(self, otro): return self is otro
    def __hash__(self): return id(self)
# endregion

# region: expandir
def eval_(e, a):
    global cuantos
    if not uno.atom(e):
        nombre, args = e
        if nombre == "LIST":
            return uno.evlis(args, a)
        if nombre == "NUEVO":
            cuantos += 1
            return Nuevo(f"V{cuantos}")
        if nombre == "MACRO":
            macros[args[0]] = args[1][0]
            return args[0]
        if isinstance(nombre, str) and nombre in macros:
            otra = uno.apply(macros[nombre], args, a)
            print("  se convierte en", escribe(otra))
            return eval_(otra, a)
    return eval_de_antes(e, a)
# endregion

uno.eval_ = eval_

for linea in open(sys.argv[1]).read().split("\n\n"):
    print(escribe(lee(linea)))
    print("  →", escribe(eval_(lee(linea), uno.SIEMPRE)))
