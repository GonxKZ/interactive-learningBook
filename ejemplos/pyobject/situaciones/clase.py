"""Qué cambia en la clase de una partícula en las situaciones de `lam-cabecera-pyobject`."""

import gc
import weakref

from mirar import contador, objeto, palabra

DESTRUIR, LLAMAR, RECORRER = 48, 128, 184


def clase_nueva(nombre="Particula"):
    def al_empezar(self):
        self.x = 0.5
        self.v = 3

    return type(nombre, (), {"__init__": al_empezar})


def la_clase_sin_nombre():
    Particula = clase_nueva()
    donde, vive = id(Particula), weakref.ref(Particula)
    quienes = sorted(type(uno).__name__ for uno in gc.get_referrers(Particula))
    print("sola, contador", contador(donde), quienes)
    p = Particula()
    print("p = Particula(), contador", contador(donde))
    del Particula
    print("del Particula, contador", contador(donde), "· type(p) da", type(p).__name__)
    del p
    print("del p, contador", contador(donde), "· sigue viva:", vive() is not None)
    gc.collect()
    print("gc.collect() · sigue viva:", vive() is not None)


def otra_clase():
    Particula, Otra = clase_nueva(), clase_nueva("Otra")
    p = Particula()
    print("Particula", contador(id(Particula)), "· Otra", contador(id(Otra)))
    antes = [palabra(id(p) + i) for i in range(-32, 64, 8)]
    p.__class__ = Otra
    cambiadas = [i for i, valor in zip(range(-32, 64, 8), antes) if palabra(id(p) + i) != valor]
    print("Particula", contador(id(Particula)), "· Otra", contador(id(Otra)), "· cambia la palabra", cambiadas)
    print("type(p) da", type(p).__name__, "· los campos están en", objeto(palabra(id(p) - 24)))


def llamar():
    Particula = clase_nueva()
    p = Particula()

    def f(*args):
        return "contesta"

    def intenta(que):
        lleno = "lleno" if palabra(id(Particula) + LLAMAR) else "0"
        try:
            print(que, "· tp_call", lleno, "· p()", p())
        except TypeError as error:
            print(que, "· tp_call", lleno, "·", error)

    intenta("sin nada")
    p.__call__ = f
    intenta("p.__call__ = f")
    Particula.__call__ = f
    intenta("Particula.__call__ = f")


def las_funciones():
    una, otra = clase_nueva(), clase_nueva("Otra")
    for nombre, byte in (("tp_dealloc", DESTRUIR), ("tp_traverse", RECORRER)):
        suya = palabra(id(una) + byte)
        print(
            nombre,
            "· la misma en dos clases:", suya == palabra(id(otra) + byte),
            "· la misma en list:", suya == palabra(id(list) + byte),
            "· cero en int:", palabra(id(int) + byte) == 0,
        )
    print("el tipo de una clase es", objeto(palabra(id(una) + 8)).__name__)


for caso in (la_clase_sin_nombre, otra_clase, llamar, las_funciones):
    print(f"[{caso.__name__}]")
    caso()
