"""El tipo de un programa que no dice ninguno, como lo busca el algoritmo de Milner."""
import sys
from ml import Constante, Funcion, Let, Llamada, Nombre, Par, lee
from tipos import BOOL, INT, Incognita, NoUnifica, Tipo, al_dia, aparece, escribe, flecha, unifica

cuantas = 0
def nueva():
    global cuantas
    cuantas += 1
    return Incognita(cuantas)

# region: esquema
class Esquema:
    """Un tipo y las incógnitas suyas que se pueden cambiar en cada uso."""
    def __init__(self, tipo, libres=()):
        self.tipo, self.libres = tipo, libres

    def copia(self):
        cambio = {una: nueva() for una in self.libres}
        def con(tipo):
            tipo = al_dia(tipo)
            if isinstance(tipo, Incognita):
                return cambio.get(tipo, tipo)
            return Tipo(tipo.nombre, [con(p) for p in tipo.partes])
        return con(self.tipo)

def generaliza(tipo, conocidos):
    """Quedan libres las que no aparecen en el tipo de nadie de fuera."""
    def sueltas(tipo):
        tipo = al_dia(tipo)
        if isinstance(tipo, Incognita):
            return {tipo}
        return set().union(*map(sueltas, tipo.partes))
    return Esquema(tipo, [una for una in sueltas(tipo)
                          if not any(aparece(una, otro.tipo) for otro in conocidos.values())])
# endregion

# region: deduce
def deduce(nodo, conocidos):
    match nodo:
        case Constante(valor):
            return BOOL if isinstance(valor, bool) else INT
        case Nombre(cual):
            return conocidos[cual].copia()
        case Funcion(parametro, cuerpo):
            entra = nueva()
            return flecha(entra, deduce(cuerpo, {**conocidos, parametro: Esquema(entra)}))
        case Llamada(funcion, dato):
            suyo, del_dato, sale = deduce(funcion, conocidos), deduce(dato, conocidos), nueva()
            unifica(suyo, flecha(del_dato, sale))
            return sale
        case Let(nombre, valor, cuerpo):
            tipo = deduce(valor, conocidos)
            esquema = generaliza(tipo, conocidos) if se_generaliza(valor) else Esquema(tipo)
            return deduce(cuerpo, {**conocidos, nombre: esquema})
        case Par(uno, otro):
            return Tipo("*", [deduce(uno, conocidos), deduce(otro, conocidos)])
# endregion

# region: valores
SIN_RESTRICCION = "--sin-restriccion" in sys.argv

def se_generaliza(valor):
    """Solo lo que ya es un valor. Una llamada puede crear algo que después cambie."""
    return SIN_RESTRICCION or isinstance(valor, (Constante, Nombre, Funcion))
# endregion

def de_fabrica():
    a, b, c = nueva(), nueva(), nueva()
    return {
        "+": Esquema(flecha(INT, flecha(INT, INT))),
        "ref": Esquema(flecha(a, Tipo("ref", [a])), [a]),
        "!": Esquema(flecha(Tipo("ref", [b]), b), [b]),
        ":=": Esquema(flecha(Tipo("ref", [c]), flecha(c, c)), [c]),
    }

def tipo_de(texto, conocidos=de_fabrica()):
    global cuantas
    cuantas = 0
    try:
        return escribe(deduce(lee(texto), conocidos), {})
    except NoUnifica as porque:
        return f"no tiene. {porque}"

if __name__ == "__main__":
    for texto in (a for a in sys.argv[1:] if not a.startswith("--")):
        print(f"{texto}\n  : {tipo_de(texto)}")
