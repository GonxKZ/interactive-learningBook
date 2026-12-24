"""El autómata más pequeño que acepta todos los finales de un texto."""

import random
from itertools import product


# region: construye
def construye(texto):
    """Añade las letras de una en una. `largo` es lo que mide el trozo
    más largo de cada estado, y `enlace`, el estado de los trozos más
    cortos que ya salían en más sitios."""
    flechas, largo, enlace = [{}], [0], [None]
    ultimo = 0
    for letra in texto:
        nuevo = len(flechas)
        flechas.append({})
        largo.append(largo[ultimo] + 1)
        enlace.append(0)
        p, ultimo = ultimo, nuevo
        while p is not None and letra not in flechas[p]:
            flechas[p][letra] = nuevo
            p = enlace[p]
        if p is None:
            continue
        q = flechas[p][letra]
        if largo[q] != largo[p] + 1:       # se parte en dos
            corto = len(flechas)
            flechas.append(dict(flechas[q]))
            largo.append(largo[p] + 1)
            enlace.append(enlace[q])
            enlace[q] = corto
            while p is not None and flechas[p].get(letra) == q:
                flechas[p][letra] = corto
                p = enlace[p]
            q = corto
        enlace[nuevo] = q
    finales = set()
    while ultimo is not None:
        finales.add(ultimo)
        ultimo = enlace[ultimo]
    return flechas, finales, largo, enlace
# endregion


# region: lee
def lee(flechas, trozo):
    """El estado al que se llega, o None si el trozo no está."""
    estado = 0
    for letra in trozo:
        estado = flechas[estado].get(letra)
        if estado is None:
            return None
    return estado
# endregion


def comprueba(texto, trozos):
    flechas, finales, _, _ = construye(texto)
    for trozo in trozos:
        estado = lee(flechas, trozo)
        assert (estado is not None) == (trozo in texto)
        assert (estado in finales) == texto.endswith(trozo)
    return len(flechas), sum(map(len, flechas))


if __name__ == "__main__":
    flechas, finales, _, _ = construye("patata")
    for estado, salen in enumerate(flechas):
        acaba = "  final" if estado in finales else ""
        va = ", ".join(f"{letra} → {a}" for letra, a in sorted(salen.items()))
        print(f"{estado}: {va}{acaba}")

    print("\nletras  textos  estados  flechas")
    for n in range(3, 11):
        mas = [0, 0]
        trozos = ["".join(t) for k in range(4)
                  for t in product("abc", repeat=k)]
        textos = list(product("abc", repeat=n))
        for texto in textos:
            estados, cuantas = comprueba("".join(texto),
                                         trozos if n < 8 else trozos[:4])
            mas = [max(mas[0], estados), max(mas[1], cuantas)]
        print(f"{n:6}{len(textos):8}{mas[0]:9}{mas[1]:9}")

    azar = random.Random(5)
    print()
    with open("libro.txt", encoding="utf-8") as archivo:
        libro = archivo.read()
    bases = "".join(azar.choices("ACGT", k=100_000))
    for que, texto in ("al azar", bases), ("libro", libro):
        flechas, *_ = construye(texto)
        print(f"{que}: {len(texto)} letras, {len(flechas) / len(texto):.2f}"
              f" estados y {sum(map(len, flechas)) / len(texto):.2f}"
              " flechas por letra")
