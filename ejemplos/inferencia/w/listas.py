"""El mismo algoritmo con listas. Basta con decir de qué tipo son las funciones que las manejan."""
from tipos import BOOL, Tipo, flecha
from w import Esquema, de_fabrica, nueva, tipo_de

# region: listas
def lista(de): return Tipo("list", [de])

a, b, c, d, e, f, g = (nueva() for _ in range(7))
CON_LISTAS = {
    **de_fabrica(),
    "nil": Esquema(lista(a), [a]),
    "cons": Esquema(flecha(b, flecha(lista(b), lista(b))), [b]),
    "hd": Esquema(flecha(lista(c), c), [c]),
    "tl": Esquema(flecha(lista(d), lista(d)), [d]),
    "null": Esquema(flecha(lista(e), BOOL), [e]),
    "si": Esquema(flecha(BOOL, flecha(f, flecha(f, f))), [f]),
    "fix": Esquema(flecha(flecha(g, g), g), [g]),
}
# endregion

# region: map
MAP = """fix (fn map => fn f => fn l =>
  si (null l) nil (cons (f (hd l)) (map f (tl l))))"""
# endregion

for texto in (MAP, "cons 1 (cons true nil)", "fix (fn largo => fn l => si (null l) 0 (largo (tl l) + 1))"):
    print(f"{texto}\n  : {tipo_de(texto, CON_LISTAS)}")
