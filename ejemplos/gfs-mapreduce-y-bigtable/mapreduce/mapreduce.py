"""Un MapReduce que cabe en una máquina, con sus M y sus R."""

import random
import zlib
from itertools import groupby


# region: motor
def reparte(clave, r):
    return zlib.crc32(clave.encode()) % r


def tarea_map(funcion, trozo, r, combina=None, reparte=reparte):
    """Deja r montones, uno para cada tarea reduce."""
    montones = [[] for _ in range(r)]
    for clave, valor in trozo:
        for par in funcion(clave, valor):
            montones[reparte(par[0], r)].append(par)
    if combina:
        montones = [list(junta(combina, monton)) for monton in montones]
    return montones


def junta(funcion, pares):
    """Ordena por clave y llama una vez por cada clave distinta."""
    ordenados = sorted(pares, key=lambda par: par[0])
    for clave, grupo in groupby(ordenados, key=lambda par: par[0]):
        yield clave, funcion(clave, (valor for _, valor in grupo))


def map_reduce(entrada, funcion, reduce, m, r, **mas):
    trozos = [entrada[n::m] for n in range(m)]
    hechas = [tarea_map(funcion, trozo, r, **mas) for trozo in trozos]
    cruzan = sum(len(clave) + len(str(valor)) + 2 for montones in hechas
                 for monton in montones for clave, valor in monton)
    # Cada reduce recoge su montón de todas las map.
    salida = [dict(junta(reduce, [par for montones in hechas
                                  for par in montones[cual]]))
              for cual in range(r)]
    return salida, cruzan
# endregion


# region: palabras
def palabras(_, texto):
    for palabra in texto.split():
        yield palabra, 1


def suma(_, cuentas):
    return sum(cuentas)
# endregion


# region: enlaces
def enlaces(pagina, texto):
    for palabra in texto.split():
        if palabra.startswith("->"):
            yield palabra[2:], pagina


def lista(_, paginas):
    return sorted(paginas)
# endregion


def corpus(cuantos, azar):
    """Documentos con las palabras repartidas como en un idioma: la
    segunda sale la mitad que la primera, la tercera un tercio..."""
    vocabulario = [f"palabra{n}" for n in range(20_000)]
    vocabulario[:4] = "de", "la", "que", "el"
    pesos = [1 / n for n in range(1, len(vocabulario) + 1)]
    return [(f"doc{n}", " ".join(azar.choices(vocabulario, pesos, k=2000)))
            for n in range(cuantos)]


if __name__ == "__main__":
    import sys
    if sys.argv[1] == "enlaces":
        web = [("ana.es", "hola ->bea.es ->blog.org"),
               ("bea.es", "mira ->ana.es"),
               ("blog.org", "leo a ->bea.es y a ->ana.es")]
        salida, _ = map_reduce(web, enlaces, lista, m=3, r=2)
        for cual, parte in enumerate(salida):
            for destino, desde in parte.items():
                print(f"archivo {cual}: {destino} <- {', '.join(desde)}")
    else:
        textos = corpus(500, random.Random(2004))
        print("un millón de palabras, 20 tareas map y 5 reduce")
        cuentas = []
        for nombre, mas in ("sin combinador", {}), ("con combinador",
                                                   {"combina": suma}):
            salida, cruzan = map_reduce(textos, palabras, suma, 20, 5,
                                        **mas)
            cuentas.append(salida)
            print(f"{nombre}: {cruzan / 1e6:5.1f} MB de map a reduce")
        print("el mismo resultado:", cuentas[0] == cuentas[1])
        partes = [sum(parte.values()) for parte in salida]
        print("palabras que recibe cada reduce:", *partes)
        print("«de» sale", next(p["de"] for p in salida if "de" in p))
