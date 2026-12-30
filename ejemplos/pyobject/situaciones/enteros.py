"""Qué hay en la memoria de unos cuantos enteros, para las situaciones de `lam-cabecera-pyobject`."""

import ctypes
import sys

from mirar import contador, corto, palabra


def cabecera(donde):
    return f"contador {contador(donde)} | desborde {corto(donde + 4)} | marcas {corto(donde + 6)}"


def entero(donde):
    """Todas las palabras de un entero, en un renglón. La etiqueta, también partida: dígitos, pequeño y signo."""
    etiqueta = palabra(donde + 16)
    digitos = [contador(donde + 24 + 4 * i) for i in range(max(etiqueta >> 3, 1))]
    partida = f"{etiqueta >> 3}·{etiqueta >> 2 & 1}·{etiqueta & 3:02b}"
    return f"{cabecera(donde)} | etiqueta {etiqueta} = {partida} | dígitos {' '.join(map(str, digitos))}"


def varios():
    for texto in ("5", "-5", "0", "257", str(2**30 - 1), str(2**30)):
        n = int(texto)
        print(n, "|", entero(id(n)), "|", sys.getsizeof(n), "bytes")


def el_uno_y_true():
    for n in (1, True):
        print(n, "|", entero(id(n)), "| tipo", type(n).__name__)
    print("True + True da", True + True)


def la_palabra_entera():
    print("los ocho primeros bytes de un 5, como un solo número:", palabra(id(5)))


def un_millon_de_cincos():
    print("un 5:", contador(id(5)))
    lista = [5] * 1_000_000
    print("y un millón más:", contador(id(5)), "· la lista ocupa", sys.getsizeof(lista), "bytes")


def uno_corriente():
    n = int("257")
    donde = id(n)
    print("n = 257, contador", contador(donde))
    m = n
    print("m = n, contador", contador(donde))
    del n, m
    k = int("258")
    print("sin ninguno, el 258 cae en el mismo sitio:", id(k) == donde)


def sumar_sin_mirar():
    """Una extensión que no sabe de inmortales suma uno a la palabra de ocho bytes, sin mirar nada."""
    n = int("201")  # También viene hecho, y es más raro que alguien lo esté usando.
    donde = id(n)
    ocho = ctypes.c_uint64.from_address(donde)
    print("al empezar:    ", cabecera(donde))
    ocho.value += 2**30 - 1
    print("tras 2**30 - 1:", cabecera(donde))
    ocho.value += 1
    print("una más:       ", cabecera(donde))
    ctypes.pythonapi._Py_Dealloc(ctypes.c_void_p(donde))
    print("al destruirlo: ", cabecera(donde), "· sigue valiendo", n)


for caso in (varios, el_uno_y_true, la_palabra_entera, un_millon_de_cincos, uno_corriente, sumar_sin_mirar):
    print(f"[{caso.__name__}]")
    caso()
