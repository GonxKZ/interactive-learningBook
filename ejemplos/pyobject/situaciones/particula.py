"""Qué dice cada palabra de una partícula en las situaciones de `lam-cabecera-pyobject`."""

import sys
import weakref

from mirar import nombres, objeto, palabra, particula


def clase_nueva():
    class Particula:
        def __init__(self):
            self.x = 0.5
            self.v = 3

    for _ in range(40):  # Las primeras de una clase traen huecos de más.
        Particula()
    return Particula


def otro_nombre():
    P = clase_nueva()
    p = P()
    donde = id(p)
    print("un nombre       ", particula(donde, P))
    q = p
    print("q = p           ", particula(donde, P))
    del q
    print("del q           ", particula(donde, P))


def referencia_debil():
    P = clase_nueva()
    p = P()
    donde = id(p)
    w = weakref.ref(p)
    print("weakref.ref(p)  ", particula(donde, P))
    print("lleva a w:", palabra(donde - 32) == id(w), "· otra vez da el mismo:", weakref.ref(p) is w)
    del p
    print("del p, y w() da", w())


def diccionario():
    P = clase_nueva()
    p = P()
    donde = id(p)
    campos = p.__dict__
    print("p.__dict__      ", particula(donde, P))
    print("usa los valores de la partícula:", palabra(id(campos) + 40) == donde + 16)
    campos["x"] = 7.5
    print("cambia x en él  ", particula(donde, P))
    print("p.x vale", p.x, "· el diccionario ocupa", sys.getsizeof(campos), "bytes")


def cambiar_un_campo():
    P = clase_nueva()
    p = P()
    donde = id(p)
    p.x = 1.5
    print("p.x = 1.5       ", particula(donde, P))
    p.x = 0.5
    del p.x
    print("del p.x         ", particula(donde, P))
    try:
        p.x
    except AttributeError as error:
        print("AttributeError:", error)
    p.x = 2.5
    print("p.x = 2.5       ", particula(donde, P))


def mas_campos():
    P = clase_nueva()
    p = P()
    donde = id(p)
    print("la clase conoce ", nombres(P))
    p.masa = 1
    print("p.masa = 1      ", particula(donde, P))
    print("la clase conoce ", nombres(P))
    p.carga = 2
    print("p.carga = 2     ", particula(donde, P))
    suyo = objeto(palabra(donde - 24))
    print(suyo, "·", sys.getsizeof(suyo), "bytes · getsizeof(p) dice", sys.getsizeof(p))


def dos_terceros_campos():
    P = clase_nueva()
    otra, p = P(), P()
    otra.color = "rojo"
    donde = id(p)
    print("otra.color = …  ", particula(donde, P))
    print("la clase conoce ", nombres(P))
    p.masa = 1
    print("p.masa = 1      ", particula(donde, P))
    print("la clase conoce ", nombres(P))


def ella_misma():
    P = clase_nueva()
    p = P()
    donde = id(p)
    p.yo = p
    print("p.yo = p        ", particula(donde, P))
    del p
    print("del p           ", particula(donde, P))


def con_una_funcion():
    P = clase_nueva()
    p = P()
    donde = id(p)

    def f():
        return "contesta"

    p.__call__ = f
    print("p.__call__ = f  ", particula(donde, P))


def leido_de_un_archivo():
    P = clase_nueva()
    p = P()
    donde = id(p)
    p.v = "v = 3".split(" = ")[1]
    print("p.v = '3'       ", particula(donde, P))
    try:
        p.v + 1
    except TypeError as error:
        print("p.v + 1 da TypeError:", error)


def de_otra_clase():
    P, Otra = clase_nueva(), clase_nueva()
    Otra.__name__ = "Otra"
    p = P()
    donde = id(p)
    p.__class__ = Otra
    print("p.__class__ = … ", particula(donde, Otra))
    print("sus campos      ", objeto(palabra(donde - 24)))


SITUACIONES = [
    otro_nombre,
    referencia_debil,
    diccionario,
    cambiar_un_campo,
    mas_campos,
    dos_terceros_campos,
    ella_misma,
    con_una_funcion,
    leido_de_un_archivo,
    de_otra_clase,
]

for caso in SITUACIONES:
    print(f"[{caso.__name__}]")
    caso()
