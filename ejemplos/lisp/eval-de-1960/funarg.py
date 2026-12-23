"""El programa de Slagle, con la lista de quien llama y con la lista de donde se escribió la función."""
import eval as uno
from lisp import NIL, escribe, lee

# region: funarg
eval_de_antes, apply_de_antes = uno.eval_, uno.apply

def eval_(e, a):
    if not uno.atom(e) and uno.car(e) == "FUNCTION":
        funcion = uno.car(uno.cdr(e))
        return ("FUNARG", (funcion, (a, NIL)))
    return eval_de_antes(e, a)

def apply(f, valores, a):
    if not uno.atom(f) and uno.car(f) == "FUNARG":
        funcion, suya = uno.car(uno.cdr(f)), uno.car(uno.cdr(uno.cdr(f)))
        return apply(funcion, valores, suya)
    return apply_de_antes(f, valores, a)
# endregion

uno.eval_, uno.apply = eval_, apply

programa = open("slagle.lisp").read()
for como in ("QUOTE", "FUNCTION"):
    print(como)
    for dato in ("(C . B)", "(A . B)", "((A . C) . B)"):
        try:
            sale = escribe(eval_(lee(programa.replace("COMO", como).replace("DATO", dato)), uno.SIEMPRE))
        except TypeError as error:
            sale = f"error: {error}"
        print(f"  {dato:14} {sale}")
