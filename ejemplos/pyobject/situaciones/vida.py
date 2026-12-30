"""Cuándo se destruye una partícula y cuándo no, en las situaciones de `lam-cabecera-pyobject`."""

import ctypes
import gc
import weakref

from mirar import contador, corto, palabra


class Particula:
    def __init__(self):
        self.x = 0.5
        self.v = 3


guardadas = []


class Terca(Particula):
    def __del__(self):
        guardadas.append(self)


def un_circulo():
    gc.collect()  # Lo que haya de antes, para que no salga en la cuenta.
    gc.disable()
    p = Particula()
    donde, vive = id(p), weakref.ref(p)
    p.yo = p
    print("p.yo = p, contador", contador(donde))
    del p
    print("del p, contador", contador(donde), "· sigue viva:", vive() is not None)
    print("gc.collect() se lleva", gc.collect(), "· sigue viva:", vive() is not None)
    gc.enable()


def salir_de_la_lista():
    def siguiente(donde):
        return palabra(donde - 16) & ~3

    def anterior(donde):
        return palabra(donde - 8) & ~3

    a, p, b = Particula(), Particula(), Particula()
    en_a, en_p, en_b = (id(uno) - 16 for uno in (a, p, b))
    print("detrás de a va p:", siguiente(id(a)) == en_p, "· delante de b, p:", anterior(id(b)) == en_p)
    del p
    print("detrás de a va b:", siguiente(id(a)) == en_b, "· delante de b, a:", anterior(id(b)) == en_a)


def guardarse_al_morir():
    def dice(que):
        llamada = "sí" if palabra(donde - 8) & 1 else "no"
        print(f"{que}, contador {contador(donde)} · ya se ha llamado a __del__: {llamada}")

    p = Terca()
    donde = id(p)
    dice("p = Terca()")
    del p
    dice("del p")
    vive = weakref.ref(guardadas[0])
    guardadas.clear()
    print("guardadas.clear() · sigue viva:", vive() is not None)


for caso in (un_circulo, salir_de_la_lista, guardarse_al_morir):
    print(f"[{caso.__name__}]")
    caso()

# Sin función, porque dentro de una `del p` resta uno sin mirar si el contador está lleno.
print("[contador_lleno]")
p = Particula()
caja = [p]
donde, vive = id(p), weakref.ref(p)
# Con 2**31 - 2 casillas de verdad harían falta 16 GiB. Se escribe la cuenta que saldría.
ctypes.c_uint32.from_address(donde).value = 2**31 - 1
print("contador 2**31 - 1:", contador(donde))
caja.append(p)
print("caja.append(p):    ", contador(donde), "· marcas", corto(donde + 6))
caja.clear()
print("caja.clear():      ", contador(donde))
del p
print("del p:             ", contador(donde), "· sigue viva:", vive() is not None)
