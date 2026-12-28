"""Un índice de palabras: de cada una, los párrafos en los que sale."""

import re
from bisect import bisect_left

# region: indice
def prepara(parrafos):
    donde = {}
    for n, parrafo in enumerate(parrafos):
        for palabra in set(re.findall(r"\w+", parrafo.lower())):
            donde.setdefault(palabra, []).append(n)
    return sorted(donde), donde


def empiezan_por(principio, palabras, donde):
    """Los párrafos con alguna palabra que empiece así."""
    i = bisect_left(palabras, principio)
    salen = set()
    while i < len(palabras) and palabras[i].startswith(principio):
        salen.update(donde[palabras[i]])
        i += 1
    return salen
# endregion


with open("libro.txt", encoding="utf-8") as archivo:
    parrafos = archivo.read().splitlines()
palabras, donde = prepara(parrafos)
print(f"{len(parrafos)} párrafos y {len(palabras)} palabras distintas\n")
print(f"{'':12}{'el índice':>11}{'de verdad':>11}")
for trozo in "servidor", "servid", "ervidor", "os serv":
    sale = empiezan_por(trozo, palabras, donde)
    hay = {n for n, p in enumerate(parrafos) if trozo in p.lower()}
    print(f"«{trozo}»".ljust(12) + f"{len(sale):11}{len(hay):11}")
