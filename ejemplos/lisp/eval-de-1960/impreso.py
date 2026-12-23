"""Las tres maneras de ejecutar una función que hay en cuatro páginas del artículo de 1960."""
import sys
import eval as uno
from lisp import NIL, escribe, lee
from eval import assoc, atom, car, cdr, cons, evlis, pair

HECHAS = ("QUOTE", "ATOM", "EQ", "COND", "CAR", "CDR", "CONS")
CONSTANTES = lee("((T . (QUOTE T)) (NIL . (QUOTE NIL)))")

def llama_por_nombre(e):
    return not atom(e) and atom(car(e)) and car(e) not in HECHAS

# Cada regla dice qué hay que calcular en lugar de `e`, y con qué lista. Si no dice nada, todo sigue igual.

# region: formula
def formula(e, a):
    if llama_por_nombre(e):
        return cons(assoc(car(e), a), evlis(cdr(e), a)), a
# endregion

# region: palabras
def palabras(e, a):
    if atom(e):
        return assoc(e, a), a
    f, args = e
    if llama_por_nombre(e):
        return cons(assoc(f, a), args), a
    if not atom(f) and car(f) == "LABEL":
        nombre, funcion = car(cdr(f)), car(cdr(cdr(f)))
        return cons(funcion, args), cons(cons(nombre, f), a)
    if not atom(f) and car(f) == "LAMBDA":
        nombres, cuerpo = car(cdr(f)), car(cdr(cdr(f)))
        return cuerpo, pair(nombres, args, a)
# endregion

# region: ejemplo
def entrecomilla(valores):
    if valores == NIL:
        return NIL
    return cons(cons("QUOTE", cons(car(valores), NIL)), entrecomilla(cdr(valores)))

def ejemplo(e, a):
    if llama_por_nombre(e):
        return cons(assoc(car(e), a), entrecomilla(evlis(cdr(e), a))), a
    return palabras(e, a)
# endregion

eval_de_antes = uno.eval_

for pagina, regla in (
    ("la fórmula, p. 17", formula),
    ("la explicación, p. 18", palabras),
    ("el ejemplo, pp. 19 y 20", ejemplo),
):
    def eval_(e, a):
        otra = regla(e, a)
        return eval_(*otra) if otra else eval_de_antes(e, a)

    uno.eval_ = eval_
    print(pagina)
    for linea in open(sys.argv[1]):
        try:
            print("  ", escribe(eval_(lee(linea), uno.SIEMPRE if regla is formula else CONSTANTES)))
        except NameError as error:
            print("   error:", error)
        except RecursionError:
            print("   no acaba")
