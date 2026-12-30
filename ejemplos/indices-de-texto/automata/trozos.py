"""Cuántos trozos distintos tiene un texto, contados de tres maneras."""

import random

from automata import construye


def con_un_conjunto(texto):
    n = len(texto)
    return len({texto[i:j] for i in range(n) for j in range(i + 1, n + 1)})


# region: array
def con_el_array(texto):
    """De cada final, los comienzos que el de antes no tenía ya."""
    antes, cuantos = "", 0
    for final in sorted(texto[i:] for i in range(len(texto))):
        comunes = 0
        for a, b in zip(antes, final):
            if a != b:
                break
            comunes += 1
        cuantos += len(final) - comunes
        antes = final
    return cuantos
# endregion


# region: automata
def con_el_automata(texto):
    """De cada estado, los trozos suyos, que miden desde uno más que los
    de su enlace hasta su largo."""
    _, _, largo, enlace = construye(texto)
    return sum(largo[v] - largo[enlace[v]] for v in range(1, len(largo)))
# endregion


for texto in "patata", "cocoloco", "aaaaaa":
    print(f"{texto}: {con_un_conjunto(texto)}, {con_el_array(texto)}"
          f" y {con_el_automata(texto)}")
azar, iguales = random.Random(14), 0
for _ in range(5000):
    texto = "".join(azar.choices("abc", k=azar.randrange(1, 40)))
    iguales += (con_un_conjunto(texto) == con_el_array(texto)
                == con_el_automata(texto))
print("de 5000 textos al azar, dan lo mismo en", iguales)
