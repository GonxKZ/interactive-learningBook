"""Las páginas de una tabla, juntas o separadas, y en qué orden."""

import random
import sys
import zlib

BLOQUE = 64 * 1024
azar = random.Random(2006)
LETRAS = "abcdefghilmnoprstu"
VOCABULARIO = ["".join(azar.choices(LETRAS, k=azar.randint(3, 9)))
               for _ in range(5000)]


def prosa(palabras):
    return " ".join(azar.choices(VOCABULARIO, k=palabras))


def paginas():
    """Cuarenta sitios de cincuenta páginas. Las de un sitio llevan la
    misma cabecera, el mismo menú y el mismo pie."""
    for sitio in range(40):
        comun = prosa(900)
        for pagina in range(50):
            yield (f"com.sitio{sitio:02}/p{pagina:02}",
                   {"language:": "ES",
                    "checksum:": f"{azar.getrandbits(32):08x}",
                    "contents:": comun + prosa(150)})


# region: archivo
def en_bloques(filas, familias):
    """Lo que iría en una SSTable: las filas en orden, y de cada una,
    solo esas familias. Los bloques van cerca de los 64 KB."""
    bloques, actual = [], b""
    for fila, celdas in filas:
        for familia in familias:
            actual += f"{fila}\0{familia}\0{celdas[familia]}\n".encode()
        if len(actual) >= BLOQUE:
            bloques.append(actual)
            actual = b""
    return bloques + [actual]
# endregion


def mide(bloques):
    return sum(map(len, bloques))


def grupos(tabla):
    todas = ["checksum:", "contents:", "language:"]
    juntas = mide(en_bloques(tabla, todas))
    aparte = mide(en_bloques(tabla, ["checksum:", "language:"]))
    print(f"para saber el idioma de las {len(tabla)} páginas se leen")
    print(f"  todo en el mismo archivo: {juntas / 1000:9.1f} kB")
    print(f"  el contenido, aparte:     {aparte / 1000:9.1f} kB")


def comprime(tabla):
    print("cada bloque de 64 KB comprimido por su lado, con zlib")
    mezcladas = tabla[:]
    azar.shuffle(mezcladas)
    for nombre, filas in (("las de un sitio, juntas", tabla),
                          ("mezcladas", mezcladas)):
        bloques = en_bloques(filas, ["contents:"])
        quedan = sum(len(zlib.compress(b)) for b in bloques)
        print(f"  {nombre:24} {mide(bloques) / quedan:5.1f} a 1")


{"grupos": grupos, "comprime": comprime}[sys.argv[1]](list(paginas()))
