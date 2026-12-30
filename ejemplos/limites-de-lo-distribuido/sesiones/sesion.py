"""Una persona que cambia de copia entre una operación y la siguiente."""

from itertools import product
from typing import NamedTuple

GUION = ("lee", "escribe", "escribe", "lee")


class Copia(NamedTuple):
    tiene: tuple = ()        # cambios aplicados, en orden


# region: garantias
def falla(hecho):
    """`hecho` son sus operaciones: qué hizo, qué cambio escribió y qué
    había en la copia al hacerlo. Devuelve qué promesas no se cumplen."""
    rotas = set()
    for i, (que, cambio, habia) in enumerate(hecho):
        leido = set().union(*(h for q, _, h in hecho[:i] if q == "lee"))
        escrito = {c for q, c, _ in hecho[:i] if q == "escribe"}
        if que == "lee" and not leido <= habia:
            rotas.add("lecturas monótonas")
        if que == "lee" and not escrito <= habia:
            rotas.add("leer lo que uno escribió")
        if que == "escribe" and not escrito <= habia:
            rotas.add("escrituras monótonas")
        if que == "escribe" and not leido <= habia:
            rotas.add("escribir después de leer")
    return rotas
# endregion


# region: camino
def recorre(elige, cuando, con_lista):
    """`elige` es la copia que toca en cada operación, y `cuando`, si las
    copias se ponen al día justo antes. Hay un cambio de otra persona
    que solo está en la primera. Devuelve lo hecho y si ha esperado."""
    copias, hecho, esperas = [{"otro"}, set()], [], 0
    conoce = set()                       # lo que ha leído y ha escrito
    for i, que in enumerate(GUION):
        if cuando[i]:
            copias = [copias[0] | copias[1]] * 2
        copias = [set(c) for c in copias]
        esta = copias[elige[i]]
        if con_lista and not conoce <= esta:
            esperas += 1                 # espera a que se ponga al día
            copias = [copias[0] | copias[1] for _ in copias]
            esta = copias[elige[i]]
        habia, cambio = frozenset(esta), None
        if que == "escribe":
            cambio = f"suyo {i}"
            esta.add(cambio)
            conoce.add(cambio)
        else:
            conoce |= habia
        hecho.append((que, cambio, habia))
    return hecho, esperas
# endregion


PROMESAS = ("lecturas monótonas", "leer lo que uno escribió",
            "escrituras monótonas", "escribir después de leer")

if __name__ == "__main__":
    for con_lista in False, True:
        cuenta, total, espera = dict.fromkeys(PROMESAS, 0), 0, 0
        for elige in product((0, 1), repeat=len(GUION)):
            for cuando in product((False, True), repeat=len(GUION)):
                hecho, esperas = recorre(elige, cuando, con_lista)
                total += 1
                espera += esperas > 0
                for promesa in falla(hecho):
                    cuenta[promesa] += 1
        print("enseñando lo que ya conoce" if con_lista
              else "sin decir nada", f"({total} recorridos)")
        for promesa in PROMESAS:
            print(f"  {promesa:26} falla en {cuenta[promesa]:3}")
        print(f"  {'tiene que esperar en':35} {espera:3}\n")
