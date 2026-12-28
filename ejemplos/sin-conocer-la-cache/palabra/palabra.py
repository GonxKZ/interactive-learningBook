"""Cuántas claves son menores que una, con una resta y sin bucle. Las
claves de 7 bits van juntas en una palabra, cada una con un 1 delante."""
CLAVES = [9, 20, 41, 63, 64, 90, 101, 120]
ANCHO = 8                                # 7 de la clave y uno delante
UNOS = sum(1 << ANCHO * i for i in range(len(CLAVES)))
DELANTE = UNOS << 7                      # el 1 que va delante


# region: compara
def empaqueta(claves):
    return sum((128 | c) << ANCHO * i for i, c in enumerate(claves))


def cuantas_menores(palabra, x):
    copias = UNOS * x                    # x, repetida en los ocho sitios
    resta = palabra - copias             # donde x > clave se gasta el 1
    quedan = resta & DELANTE
    return len(CLAVES) - quedan.bit_count()
# endregion


def dibuja(palabra):
    return " ".join(f"{palabra >> ANCHO * i & 255:08b}"
                    for i in reversed(range(len(CLAVES))))


juntas = empaqueta(CLAVES)
x = 70
print("claves ", dibuja(juntas))
print(f"− {x:2} ×8", dibuja(UNOS * x))
print("       ", dibuja(juntas - UNOS * x))
print("quedan ", dibuja(juntas - UNOS * x & DELANTE))
print(f"menores que {x}: {cuantas_menores(juntas, x)}")

bien = all(cuantas_menores(juntas, x) == sum(c < x for c in CLAVES)
           for x in range(128))
print("igual que contarlas, con las 128 que hay:", "sí" if bien else "no")
