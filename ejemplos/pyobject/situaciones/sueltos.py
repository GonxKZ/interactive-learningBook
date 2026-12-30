"""Lo demás que se cuenta de cada pieza de `lam-cabecera-pyobject`: tamaños, límites y errores."""

import gc
import sys
import tracemalloc
import weakref

from mirar import contador, corto, nombres, objeto, octeto, palabra


class Particula:
    def __init__(self):
        self.x = 0.5
        self.v = 3


def clase_con(campos):
    """Una clase con tantos campos. En una escrita a mano, `__static_attributes__` lo rellena el compilador."""
    suyos = tuple(sys.intern(f"campo_{i:02}") for i in range(campos))

    def al_empezar(self):
        for nombre in suyos:
            setattr(self, nombre, 0)

    return type("Particula", (), {"__init__": al_empezar, "__static_attributes__": suyos})


def cuanto_ocupa(clase):
    """Los bytes que hay de una partícula a la siguiente, cuando ya se han hecho muchas."""
    muchas = [clase() for _ in range(3000)]
    entre = [abs(id(b) - id(a)) for a, b in zip(muchas[1000:], muchas[1001:])]
    return max(set(entre), key=entre.count)


def por_campos():
    for campos in range(6):
        clase = clase_con(campos)
        print(f"{campos} campos · {cuanto_ocupa(clase)} bytes · getsizeof dice {sys.getsizeof(clase())}")


def el_limite_de_nombres():
    for campos in (29, 30, 31):
        clase = clase_con(campos)
        clase()
        p = clase()
        diccionario = "sí" if palabra(id(p) - 24) else "no"
        print(f"{campos} campos · {len(nombres(clase))} nombres en la clase · nace con diccionario: {diccionario}")


def la_particula_y_su_clase():
    p = Particula()
    print("__static_attributes__", Particula.__static_attributes__)
    print("p.__sizeof__()", p.__sizeof__(), "· getsizeof(p)", sys.getsizeof(p), "· la clase", sys.getsizeof(Particula))
    print("se refiere a", [getattr(uno, "__name__", uno) for uno in gc.get_referents(p)])
    print("callable(p)", callable(p), "· callable(Particula)", callable(Particula))


def con_slots():
    class Particula:
        __slots__ = ("x", "v")

    p = Particula()
    print(cuanto_ocupa(Particula), "bytes · getsizeof dice", sys.getsizeof(p))
    try:
        p.masa = 1
    except AttributeError as error:
        print(error)


def la_x_de_la_clase():
    class Particula:
        x = 7

        def __init__(self):
            self.x = 0.5

    p = Particula()
    print("p.x", p.x)
    del p.x
    print("del p.x, y p.x da", p.x)


def sin_vuelta_atras():
    for _ in range(60):
        p = Particula()

    def cuenta(que):
        cuatro = [octeto(id(p) + 16 + i) for i in range(4)]
        print(que, "· caben, hay, dentro, valen", cuatro, "· diccionario", "sí" if palabra(id(p) - 24) else "no")

    cuenta("con dos campos")
    p.masa = 1
    p.carga = 2
    cuenta("con cuatro")
    del p.masa, p.carga
    cuenta("otra vez con dos")


def lo_que_cuesta_vars():
    """El diccionario usa los huecos de la partícula, y `getsizeof` los vuelve a contar."""
    varias = [Particula() for _ in range(1000)]
    gc.collect()
    recientes = [{} for _ in range(100)]  # Gastan los que CPython guarda para volver a usarlos.
    tracemalloc.start()
    antes = tracemalloc.get_traced_memory()[0]
    for p in varias:
        vars(p)
    pedidos = tracemalloc.get_traced_memory()[0] - antes
    tracemalloc.stop()
    print("cada diccionario pide", pedidos // len(varias), "bytes · getsizeof dice", sys.getsizeof(vars(p)))
    del recientes


def en_la_lista():
    for cosa in (Particula(), tuple([1, 2])):
        gc.collect()
        siguiente = "lleno" if palabra(id(cosa) - 16) else "0"
        print(type(cosa).__name__, "· gc.is_tracked", gc.is_tracked(cosa), "· _gc_next", siguiente)


def quien_admite_una_debil():
    for cosa in (Particula(), {1}, Particula, 5, 0.5, "hola", (1, 2), [1], {"a": 1}):
        try:
            weakref.ref(cosa)
            print(type(cosa).__name__, "· sí")
        except TypeError as error:
            print(type(cosa).__name__, "·", error)


def varias_debiles():
    p = Particula()

    def avisa(_):
        pass

    una, otra = weakref.ref(p), weakref.ref(p)
    primera, segunda = weakref.ref(p, avisa), weakref.ref(p, avisa)
    print("sin aviso, la misma:", una is otra, "· con aviso, la misma:", primera is segunda)
    print("en la lista hay", weakref.getweakrefcount(p))


def una_cadena_larga():
    primera = cadena = Particula()
    ultima = weakref.ref(primera)
    for _ in range(1_000_000):
        siguiente = Particula()
        siguiente.x = cadena
        cadena = siguiente
    del primera, siguiente
    print("1000001 partículas en cadena · sigue viva la última:", ultima() is not None)
    del cadena
    print("del cadena · sigue viva la última:", ultima() is not None)


def otra_clase_para_un_5():
    class Raro(int):
        pass

    try:
        (5).__class__ = Raro
    except TypeError as error:
        print(error)


def otros_enteros():
    for cosa in (None, 3):
        print(f"{cosa!r} | contador {contador(id(cosa))} | marcas {corto(id(cosa) + 6)}")
    for cosa in (True, 1):
        donde = id(cosa)
        print(
            f"{cosa!r} | contador {contador(donde)} | marcas {corto(donde + 6)} | tipo {objeto(palabra(donde + 8)).__name__}"
            f" | dígito {contador(donde + 24)} | {sys.getsizeof(cosa)} bytes"
        )
    grande = 1 << 1000
    print("1 << 1000 |", palabra(id(grande) + 16) >> 3, "dígitos |", sys.getsizeof(grande), "bytes")


for caso in (
    por_campos,
    el_limite_de_nombres,
    la_particula_y_su_clase,
    con_slots,
    la_x_de_la_clase,
    sin_vuelta_atras,
    lo_que_cuesta_vars,
    en_la_lista,
    quien_admite_una_debil,
    varias_debiles,
    una_cadena_larga,
    otra_clase_para_un_5,
    otros_enteros,
):
    print(f"[{caso.__name__}]")
    caso()
