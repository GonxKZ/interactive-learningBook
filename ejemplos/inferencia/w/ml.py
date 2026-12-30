"""Un trozo de ML: funciones, llamadas, `let`, pares, enteros y booleanos. Lee el texto y da un árbol."""
import re
from dataclasses import dataclass

# region: arbol
@dataclass
class Nombre:
    cual: str

@dataclass
class Constante:
    valor: int | bool

@dataclass
class Funcion:          # fn x => cuerpo
    parametro: str
    cuerpo: object

@dataclass
class Llamada:          # f x
    funcion: object
    dato: object

@dataclass
class Let:              # let x = valor in cuerpo
    nombre: str
    valor: object
    cuerpo: object

@dataclass
class Par:              # (a, b)
    uno: object
    otro: object
# endregion

def lee(texto):
    fichas = re.findall(r"=>|:=|[A-Za-z_]\w*|\d+|\S", texto) + [None]
    for ficha in fichas[:-1]:
        if not re.fullmatch(r"=>|:=|\w+|[()=,+!]", ficha):
            raise SyntaxError(f"aquí no se usa «{ficha}»")

    def toma(esperada=None):
        ficha = fichas.pop(0)
        if esperada is not None and ficha != esperada:
            raise SyntaxError(f"iba «{esperada}» y hay «{ficha}»")
        return ficha

    def expresion():
        if fichas[0] == "fn":
            toma()
            parametro = toma()
            toma("=>")
            return Funcion(parametro, expresion())
        if fichas[0] == "let":
            toma()
            nombre = toma()
            toma("=")
            valor = expresion()
            toma("in")
            return Let(nombre, valor, expresion())
        return asigna()

    # `a + b` es una llamada como las demás: ((suma a) b).
    def operacion(signo, lado):
        izquierda = lado()
        while fichas[0] == signo:
            toma()
            izquierda = Llamada(Llamada(Nombre(signo), izquierda), lado())
        return izquierda

    # En `r := !r + 1` primero se suma y después se guarda.
    def asigna():
        return operacion(":=", suma)

    def suma():
        return operacion("+", llamadas)

    def llamadas():
        funcion = pieza()
        while fichas[0] is not None and re.match(r"[\w(!]", fichas[0]) and fichas[0] not in ("in", "fn", "let"):
            funcion = Llamada(funcion, pieza())
        return funcion

    def pieza():
        ficha = toma()
        if ficha == "(":
            dentro = expresion()
            if fichas[0] == ",":
                toma()
                dentro = Par(dentro, expresion())
            toma(")")
            return dentro
        if ficha == "!":
            return Llamada(Nombre("!"), pieza())
        if ficha.isdigit():
            return Constante(int(ficha))
        return Constante(ficha == "true") if ficha in ("true", "false") else Nombre(ficha)

    arbol = expresion()
    toma(None)
    if fichas:
        raise SyntaxError(f"sobra desde «{fichas[0]}»")
    return arbol
