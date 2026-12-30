"""Ejecuta el mismo ML sin mirar los tipos antes. Una suma con algo que no es un entero sale mal."""
import sys
from ml import Constante, Funcion, Let, Llamada, Nombre, Par, lee

class SaleMal(Exception):
    pass

def valor_de(nodo, entorno):
    match nodo:
        case Constante(valor): return valor
        case Nombre(cual): return entorno[cual]
        case Funcion(parametro, cuerpo): return lambda dato: valor_de(cuerpo, {**entorno, parametro: dato})
        case Llamada(funcion, dato):
            suya, suyo = valor_de(funcion, entorno), valor_de(dato, entorno)
            if not callable(suya):
                raise SaleMal(f"se ha llamado a {escrito(suya)} como si fuera una función")
            return suya(suyo)
        case Let(nombre, valor, cuerpo):
            return valor_de(cuerpo, {**entorno, nombre: valor_de(valor, entorno)})
        case Par(uno, otro): return valor_de(uno, entorno), valor_de(otro, entorno)

def suma(a):
    def con(b):
        for uno in (a, b):
            if type(uno) is not int:
                raise SaleMal(f"se ha sumado {escrito(uno)}, que no es un entero")
        return a + b
    return con

def abre(caja):
    if not isinstance(caja, list):
        raise SaleMal(f"se ha usado {escrito(caja)} como si fuera una caja")
    return caja

def guarda(caja):
    abre(caja)
    def con(valor):
        caja[0] = valor
        return valor
    return con

def escrito(valor):
    if isinstance(valor, tuple):
        return f"({escrito(valor[0])}, {escrito(valor[1])})"
    if isinstance(valor, list):
        return "una caja"
    return "una función" if callable(valor) else str(valor).lower()

DE_FABRICA = {"+": suma, "ref": lambda valor: [valor], "!": lambda caja: abre(caja)[0], ":=": guarda}

if __name__ == "__main__":
    for texto in sys.argv[1:]:
        try:
            print(f"{texto}\n  = {escrito(valor_de(lee(texto), DE_FABRICA))}")
        except SaleMal as porque:
            print(f"{texto}\n  sale mal: {porque}")
