import sys
from hashlib import blake2b


# region: sitios
def huella_y_sitios(clave, tercio, semilla):
    h = blake2b(f"{semilla} {clave}".encode(), digest_size=32).digest()
    a, b, c, d = (int.from_bytes(h[i:i + 8]) for i in (0, 8, 16, 24))
    sitios = (a % tercio, tercio + b % tercio, 2 * tercio + c % tercio)
    return d % 256, sitios
# endregion


# region: pelar
def pelar(claves, tercio, semilla):
    """El orden en que se quitan las claves, cada una con su casilla."""
    en = [set() for _ in range(3 * tercio)]
    for clave in claves:
        for sitio in huella_y_sitios(clave, tercio, semilla)[1]:
            en[sitio].add(clave)
    solas = [s for s in range(3 * tercio) if len(en[s]) == 1]
    orden = []
    while solas:
        sitio = solas.pop()
        if len(en[sitio]) != 1:
            continue
        clave = min(en[sitio])
        orden.append((clave, sitio))
        for otro in huella_y_sitios(clave, tercio, semilla)[1]:
            en[otro].discard(clave)
            if len(en[otro]) == 1:
                solas.append(otro)
    return orden if len(orden) == len(claves) else None
# endregion


# region: rellenar
def rellenar(orden, tercio, semilla):
    tabla = [0] * (3 * tercio)
    for clave, suya in reversed(orden):
        huella, sitios = huella_y_sitios(clave, tercio, semilla)
        for sitio in sitios:
            if sitio != suya:
                huella ^= tabla[sitio]
        tabla[suya] = huella
    return tabla


def quiza(tabla, tercio, semilla, clave):
    huella, (a, b, c) = huella_y_sitios(clave, tercio, semilla)
    return tabla[a] ^ tabla[b] ^ tabla[c] == huella
# endregion


def construir(claves, tercio):
    semilla = 0
    while (orden := pelar(claves, tercio, semilla)) is None:
        semilla += 1
    return semilla, orden, rellenar(orden, tercio, semilla)


def seis():
    claves = ["123456", "futbol", "tequiero", "secreto", "abc123", "hola"]
    tercio = 4
    semilla, orden, tabla = construir(claves, tercio)
    print("clave     huella  casillas")
    for clave in claves:
        huella, sitios = huella_y_sitios(clave, tercio, semilla)
        print(f"{clave:<10}{huella:02x}      {sitios}")
    print("\nse quitan:", ", ".join(f"{c} por la {s}" for c, s in orden))
    print("\ntabla:", " ".join(f"{v:02x}" for v in tabla))
    for clave in ("tequiero", "farola"):
        huella, (a, b, c) = huella_y_sitios(clave, tercio, semilla)
        sale = tabla[a] ^ tabla[b] ^ tabla[c]
        print(f"{clave}: {tabla[a]:02x} ^ {tabla[b]:02x} ^ {tabla[c]:02x}"
              f" = {sale:02x}, y su huella es {huella:02x}")


def tasa():
    n = 100_000
    claves = [f"dentro {i}" for i in range(n)]
    tercio = (int(1.23 * n) + 32) // 3
    semilla, _, tabla = construir(claves, tercio)
    print(f"intentos: {semilla + 1}")
    print(f"casillas: {len(tabla)}, sin usar: {tabla.count(0)}")
    pierde = sum(not quiza(tabla, tercio, semilla, c) for c in claves)
    print(f"claves que se pierden: {pierde}")
    consultas = 400_000
    van = sum(quiza(tabla, tercio, semilla, f"fuera {i}")
              for i in range(consultas))
    medida = f"{100 * van / consultas:.3f}".replace(".", ",")
    print(f"dice quizá de {van} de {consultas} que no están: {medida} %")


{"seis": seis, "tasa": tasa}[sys.argv[1]]()
