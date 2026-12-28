"""Lo que le pasa a un texto de verdad al transformarlo."""

import bz2
import random
import sys
import zlib
from collections import Counter
from itertools import groupby
from math import log2

with open("libro.txt", encoding="utf-8") as archivo:
    LIBRO = archivo.read()


# region: transforma
def finales(texto):
    # Ningún trozo de 60 letras se repite, y con ellas basta.
    return sorted(range(len(texto)), key=lambda i: texto[i:i + 60])


def transforma(texto):
    return "".join(texto[i - 1] for i in finales(texto))
# endregion


# region: rachas
def rachas(texto):
    return sum(1 for _ in groupby(texto))
# endregion


# region: entropia
def bits_por_letra(texto, k):
    """Lo que hace falta de media para cada letra si se saben las `k`
    que tiene delante."""
    juntas = Counter(texto[i:i + k + 1] for i in range(len(texto) - k))
    delante = Counter()
    for trozo, veces in juntas.items():
        delante[trozo[:k]] += veces
    return sum(veces * log2(delante[trozo[:k]] / veces)
               for trozo, veces in juntas.items()) / (len(texto) - k)
# endregion


def agrupadas():
    orden = [i for i in finales(LIBRO) if LIBRO.startswith("uer", i)]
    print(f"los {len(orden)} finales que empiezan por «uer», y algunos:")
    print("  L: " + "".join(LIBRO[i - 1] for i in orden))
    for i in orden[::6]:
        print(f"  {LIBRO[i - 1]} | {LIBRO[i:i + 34].splitlines()[0]}…")


def medidas():
    azar = random.Random(7)
    revuelto = "".join(azar.sample(LIBRO, len(LIBRO)))
    print(f"{'':26}{'el libro':>10}{'revuelto':>10}{'ACGT':>8}")
    textos = [LIBRO, revuelto,
              "".join(azar.choices("ACGT", k=len(LIBRO)))]
    fila = "{:26}{:10}{:10}{:8}".format
    print(fila("letras", *map(len, textos)))
    print(fila("rachas", *map(rachas, textos)))
    print(fila("rachas al transformarlo",
               *(rachas(transforma(t)) for t in textos)))
    fila = "{:26}{:10.2f}{:10.2f}{:8.2f}".format
    print("bits por letra")
    for k in range(4):
        print(fila(f"  sabiendo {k} de delante",
                   *(bits_por_letra(t, k) for t in textos)))
    for nombre, comprime in ("zlib", zlib.compress), ("bzip2", bz2.compress):
        print(fila(f"  con {nombre}",
                   *(8 * len(comprime(t.encode())) / len(t) for t in textos)))


agrupadas() if sys.argv[1] == "agrupadas" else medidas()
