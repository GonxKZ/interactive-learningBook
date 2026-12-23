"""python3 busca.py parejo|bordes cuantos [programa]"""

import random
import sys

from contesta import contesta

MENOR, MAYOR = -(2**63), 2**63 - 1


# region: modelo
def modelo(a, signo, b):
    """Lo que dice la especificación de L. Los enteros de Python no se desbordan nunca."""
    if signo in "/%" and b == 0:
        return "division-por-cero"
    cociente = abs(a) // abs(b) if b else 0
    if (a < 0) != (b < 0):
        cociente = -cociente
    exacto = {"+": a + b, "-": a - b, "*": a * b, "/": cociente, "%": a - b * cociente}[signo]
    return str(exacto) if MENOR <= exacto <= MAYOR else "desbordamiento"
# endregion


# region: generadores
def parejo(azar):
    return azar.randint(MENOR, MAYOR)


BORDES = [0, 1, -1, 2, -2, MAYOR, MAYOR - 1, MENOR, MENOR + 1]


def con_bordes(azar):
    if azar.random() < 0.5:
        return azar.choice(BORDES)
    return azar.randint(-(2 ** azar.randrange(64)), 2 ** azar.randrange(64) - 1)
# endregion


# region: comprueba
def comprueba(numero, cuantos, programa, semilla=1):
    """Devuelve el primer caso en el que no coinciden, y cuántos llevaba."""
    azar = random.Random(semilla)
    casos = [(numero(azar), azar.choice("+-*/%"), numero(azar)) for _ in range(cuantos)]
    for i, (caso, sale) in enumerate(zip(casos, contesta(casos, programa))):
        if sale != modelo(*caso):
            return caso, i + 1
    return None, cuantos
# endregion


# region: encoge
def menores(n):
    """Números más cerca del cero que `n`. Primero los más pequeños, y luego cada vez más cerca de `n`."""
    for cerca in range(min(abs(n), 4)):
        yield cerca
        yield -cerca
    paso = abs(n) // 2
    while paso:
        yield abs(n) - paso
        yield paso - abs(n)
        paso //= 2


def encoge(caso, falla):
    a, signo, b = caso
    for otro in [(n, signo, b) for n in menores(a)] + [(a, signo, n) for n in menores(b)]:
        if falla(otro):
            print("  sigue fallando", *otro)
            return encoge(otro, falla)
    return caso
# endregion


if __name__ == "__main__":
    como, cuantos, *otro = sys.argv[1:]
    programa = otro[0] if otro else "./calcula"
    numero = {"parejo": parejo, "bordes": con_bordes}[como]
    caso, vistos = comprueba(numero, int(cuantos), programa)
    if caso is None:
        print(f"{vistos} casos, y coinciden en todos")
    else:
        print(f"no coinciden en el caso {vistos}:", *caso)
        print("  la especificación:", modelo(*caso))
        print("  el programa:      ", *contesta([caso], programa))
        falla = lambda otro: contesta([otro], programa) != [modelo(*otro)]
        print("el más pequeño:", *encoge(caso, falla))
