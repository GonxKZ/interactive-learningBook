"""La tabla de Maglev: quién la llena, y cuánto cambia si falta uno."""

import hashlib
import sys
from bisect import bisect_left
from collections import Counter
from functools import cache


def numero(texto):
    return int.from_bytes(hashlib.sha256(texto.encode()).digest()[:8])


def salidas(nombre, casillas):
    """Dónde empieza cada servidor y cuánto salta, sacado de su nombre."""
    return (numero(f"{nombre}/empieza") % casillas,
            numero(f"{nombre}/salta") % (casillas - 1) + 1)


# region: llena
def llena(servidores, casillas):
    """Por turnos, cada uno coge la primera de su lista que quede libre."""
    tabla = [None] * casillas
    probadas = dict.fromkeys(servidores, 0)
    ocupadas = 0
    while True:
        for nombre, (empieza, salta) in servidores.items():
            while True:
                casilla = (empieza + probadas[nombre] * salta) % casillas
                probadas[nombre] += 1
                if tabla[casilla] is None:
                    break
            tabla[casilla] = nombre
            ocupadas += 1
            if ocupadas == casillas:
                return tabla
# endregion


@cache
def sitios_de(nombre, cuantos):
    return [numero(f"{nombre}#{punto}") for punto in range(cuantos)]


# region: anillo
def anillo(servidores, casillas, cuantos):
    """Cada casilla es del primer punto que haya a partir de ella."""
    de_quien = {sitio: nombre for nombre in servidores
                for sitio in sitios_de(nombre, cuantos)}
    sitios = sorted(de_quien)
    return [de_quien[sitios[bisect_left(sitios, casilla * 2**64 // casillas)
                            % len(sitios)]] for casilla in range(casillas)]
# endregion


def resto(servidores, casillas):
    nombres = list(servidores)
    return [nombres[casilla % len(nombres)] for casilla in range(casillas)]


def siete():
    tres = {"B0": (3, 4), "B1": (0, 2), "B2": (3, 1)}
    for nombre, (empieza, salta) in tres.items():
        lista = [(empieza + vez * salta) % 7 for vez in range(7)]
        print(f"{nombre}  empieza en {empieza} y salta {salta}:", *lista)
    con_todos = llena(tres, 7)
    del tres["B1"]
    sin_uno = llena(tres, 7)
    print("casilla ", *(f"{casilla:2}" for casilla in range(7)))
    print("con los tres", *con_todos)
    print("sin B1      ", *sin_uno)


def compara():
    casillas = 65_537
    print(f"{casillas} casillas")
    print(f"{'':28}{'el que menos':>13}{'el que más':>12}{'cambian':>9}")
    for cuantos in 100, 1000:
        todos = {f"s{n}": salidas(f"s{n}", casillas) for n in range(cuantos)}
        menos_uno = {n: v for n, v in todos.items() if n != "s7"}
        for nombre, manera in (
            ("el resto de dividir", resto),
            ("anillo, 1000 puntos", lambda s, c: anillo(s, c, 1000)),
            ("Maglev", llena),
        ):
            antes, despues = manera(todos, casillas), manera(menos_uno,
                                                             casillas)
            suyas = Counter(antes)
            media = casillas / cuantos
            # Las del que falta tienen que cambiar. Las otras, no.
            otras = sum(a != d for a, d in zip(antes, despues)
                        if a != "s7")
            print(f"{cuantos:5} {nombre:22}"
                  f"{100 * min(suyas.values()) / media:11.1f} %"
                  f"{100 * max(suyas.values()) / media:10.1f} %"
                  f"{100 * otras / casillas:7.1f} %")


if __name__ == "__main__":
    {"siete": siete, "compara": compara}[sys.argv[1]]()
