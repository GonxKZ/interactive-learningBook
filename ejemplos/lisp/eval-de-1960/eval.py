"""El eval de McCarthy, con sus nombres. `a` es la lista de parejas: cada nombre, con lo que vale."""
from lisp import NIL, escribe, lee

# region: elementales
def car(x):
    if atom(x): raise TypeError(f"{x} no tiene car")
    return x[0]

def cdr(x):
    if atom(x): raise TypeError(f"{x} no tiene cdr")
    return x[1]

def cons(x, y): return (x, y)
def atom(x): return isinstance(x, str)
def verdad(si): return "T" if si else NIL
# endregion

# region: listas
def assoc(nombre, a):
    if a == NIL:
        raise NameError(f"{escribe(nombre)} no está en la lista")
    return cdr(car(a)) if car(car(a)) == nombre else assoc(nombre, cdr(a))

def pair(nombres, valores, a):
    if nombres == NIL:
        return a
    return cons(cons(car(nombres), car(valores)), pair(cdr(nombres), cdr(valores), a))
# endregion

# region: eval
def eval_(e, a):
    if atom(e):
        return assoc(e, a)
    f, args = car(e), cdr(e)
    if f == "QUOTE": return car(args)
    if f == "ATOM":  return verdad(atom(eval_(car(args), a)))
    if f == "EQ":    return verdad(eval_(car(args), a) == eval_(car(cdr(args)), a))
    if f == "COND":  return evcon(args, a)
    if f == "CAR":   return car(eval_(car(args), a))
    if f == "CDR":   return cdr(eval_(car(args), a))
    if f == "CONS":  return cons(eval_(car(args), a), eval_(car(cdr(args)), a))
    return apply(f, evlis(args, a), a)
# endregion

# region: apply
def apply(f, valores, a):
    if atom(f):
        return apply(assoc(f, a), valores, a)
    if car(f) == "LAMBDA":
        nombres, cuerpo = car(cdr(f)), car(cdr(cdr(f)))
        return eval_(cuerpo, pair(nombres, valores, a))
    if car(f) == "LABEL":
        nombre, funcion = car(cdr(f)), car(cdr(cdr(f)))
        return apply(funcion, valores, cons(cons(nombre, f), a))
    raise TypeError(f"{escribe(f)} no es una función")

def evcon(casos, a):
    if eval_(car(car(casos)), a) != NIL:
        return eval_(car(cdr(car(casos))), a)
    return evcon(cdr(casos), a)

def evlis(args, a):
    return NIL if args == NIL else cons(eval_(car(args), a), evlis(cdr(args), a))
# endregion

SIEMPRE = lee("((T . T) (NIL . NIL))")

if __name__ == "__main__":
    import sys
    for linea in open(sys.argv[1]):
        if linea.strip():
            print(escribe(eval_(lee(linea), SIEMPRE)))
