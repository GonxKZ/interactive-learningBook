"""El eval de antes, con LIST añadido, y un programa que deriva fórmulas."""
import eval as uno
from lisp import escribe, lee

# region: con-list
eval_de_antes = uno.eval_

def eval_(e, a):
    if not uno.atom(e) and uno.car(e) == "LIST":
        return uno.evlis(uno.cdr(e), a)
    return eval_de_antes(e, a)
# endregion

uno.eval_ = eval_

print(escribe(eval_(lee(open("derivada.lisp").read()), uno.SIEMPRE)))
