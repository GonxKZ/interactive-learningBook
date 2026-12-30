"""¿Depende el resultado del orden en que llegan las cosas?"""

import random
from fractions import Fraction

from mapreduce import corpus, map_reduce, palabras, suma


def media(_, valores):
    valores = list(valores)
    return Fraction(sum(valores), len(valores))


def largos(_, texto):
    for palabra in texto.split():
        yield palabra[0], len(palabra)


# region: prueba
def depende(funcion, reduce, combina, veces=30):
    """Baraja los documentos y cambia M y R. Devuelve la primera vuelta
    en la que sale otra cosa, o nada."""
    azar = random.Random(7)
    textos = corpus(12, azar)
    esperado = None
    for vuelta in range(veces):
        azar.shuffle(textos)
        m, r = azar.randint(1, 12), azar.randint(1, 6)
        partes, _ = map_reduce(textos, funcion, reduce, m, r,
                               combina=combina)
        junto = {}
        for parte in partes:
            assert not junto.keys() & parte.keys()   # nadie sale dos veces
            junto |= parte
        esperado = esperado or junto
        if junto != esperado:
            return vuelta
    return None
# endregion


if __name__ == "__main__":
    for nombre, que in (
        ("contar palabras", (palabras, suma, None)),
        ("contar palabras, combinando", (palabras, suma, suma)),
        ("largo medio", (largos, media, None)),
        ("largo medio, combinando", (largos, media, media)),
    ):
        vuelta = depende(*que)
        dice = "sale lo mismo" if vuelta is None else \
            f"cambia en la vuelta {vuelta}"
        print(f"{nombre}: {dice}")
