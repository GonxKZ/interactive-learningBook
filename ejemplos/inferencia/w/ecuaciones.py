"""Recorre un programa, pone una incógnita donde no sabe el tipo y apunta las igualdades. Con --resuelve, las gasta."""
import sys
from ml import Constante, Funcion, Llamada, Nombre, lee
from tipos import BOOL, INT, Incognita, escribe, flecha, unifica

apuntadas, hechas = [], []

def nueva():
    hechas.append(Incognita(len(hechas) + 1))
    return hechas[-1]

# region: recorre
def recorre(nodo, conocidos):
    match nodo:
        case Constante(valor):
            return BOOL if isinstance(valor, bool) else INT
        case Nombre(cual):
            return conocidos[cual]
        case Funcion(parametro, cuerpo):
            entra = nueva()
            return flecha(entra, recorre(cuerpo, {**conocidos, parametro: entra}))
        case Llamada(funcion, dato):
            suyo, del_dato, sale = recorre(funcion, conocidos), recorre(dato, conocidos), nueva()
            apuntadas.append((suyo, flecha(del_dato, sale), nodo))
            return sale
# endregion

def dice(nodo):
    match nodo:
        case Constante(valor): return str(valor).lower()
        case Nombre(cual): return cual
        case Funcion(parametro, cuerpo): return f"(fn {parametro} => {dice(cuerpo)})"
        case Llamada(funcion, dato):
            return f"{dice(funcion)} {'(' + dice(dato) + ')' if isinstance(dato, Llamada) else dice(dato)}"

programa = next(a for a in sys.argv[1:] if not a.startswith("--"))
todo = recorre(lee(programa), {"+": flecha(INT, flecha(INT, INT))})
print("el programa entero:", escribe(todo))
for uno, otro, nodo in apuntadas:
    if "--resuelve" in sys.argv:
        antes = f"{escribe(uno)} = {escribe(otro)}"
        unifica(uno, otro)
        print(f"{antes:32} queda {escribe(todo)}")
    else:
        print(f"por {dice(nodo):12} {escribe(uno)} = {escribe(otro)}")
