"""El eval con la regla del artículo de 1960 para una función a la que se llama por su nombre."""
import sys
import eval as uno
from lisp import escribe, lee
from eval import assoc, atom, car, cdr, cons, evlis

# region: impreso
hechas = ("QUOTE", "ATOM", "EQ", "COND", "CAR", "CDR", "CONS")
eval_de_antes = uno.eval_

def eval_(e, a):
    if not atom(e) and atom(car(e)) and car(e) not in hechas:
        return eval_(cons(assoc(car(e), a), evlis(cdr(e), a)), a)
    return eval_de_antes(e, a)
# endregion

uno.eval_ = eval_

for linea in open(sys.argv[1]):
    try:
        print(escribe(eval_(lee(linea), uno.SIEMPRE)))
    except NameError as error:
        print("error:", error)
