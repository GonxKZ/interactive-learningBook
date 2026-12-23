"""Columnas de Arrow en las que falta algo."""

import struct

EDADES = [300, None, 12, 45, None]
NOTAS = ["chispa", None, "", "humo"]


# region: mapa
def mapa(valores):
    """Un bit por valor, empezando por el de menos peso. Un 1 es que
    está."""
    bytes_ = bytearray((len(valores) + 7) // 8)
    for j, valor in enumerate(valores):
        if valor is not None:
            bytes_[j // 8] |= 1 << j % 8
    return bytes(bytes_)
# endregion


# region: textos
def textos(valores):
    """Las letras seguidas, y dónde empieza cada uno. Sobra un número al
    final, que es donde acaba el último."""
    letras, sitios = b"", [0]
    for valor in valores:
        letras += (valor or "").encode()
        sitios.append(len(letras))
    return sitios, letras


def texto(j, sitios, letras):
    return letras[sitios[j]:sitios[j + 1]].decode()
# endregion


if __name__ == "__main__":
    print("edades ", EDADES)
    print("  mapa    ", f"{mapa(EDADES)[0]:08b}")
    numeros = struct.pack("<5I", *(e or 0 for e in EDADES))
    print("  números ", numeros.hex(" ", 4))
    sitios, letras = textos(NOTAS)
    print("notas  ", NOTAS)
    print("  mapa    ", f"{mapa(NOTAS)[0]:08b}")
    print("  sitios  ", *sitios)
    print("  letras  ", letras.decode())
    print("  la última empieza en", sitios[3], "y es", texto(3, sitios, letras))
