"""Enteros que ocupan lo que necesitan."""

import sys


# region: escribe
def varint(n):
    """Siete bits en cada byte, empezando por los de menos peso. El bit
    que sobra dice si después viene otro."""
    trozos = bytearray()
    while n > 0x7F:
        trozos.append(n & 0x7F | 0x80)
        n >>= 7
    trozos.append(n)
    return bytes(trozos)
# endregion


# region: lee
def lee(bytes_):
    valor = 0
    for i, byte in enumerate(bytes_):
        valor |= (byte & 0x7F) << 7 * i
        if byte < 0x80:
            return valor
    raise ValueError("se acaba a la mitad de un número")
# endregion


# region: zigzag
def zigzag(n, ancho=32):
    """0, -1, 1, -2, 2… pasan a ser 0, 1, 2, 3, 4…"""
    return (n << 1 ^ n >> ancho - 1) & 2**64 - 1


def deshace(z):
    return z >> 1 ^ -(z & 1)
# endregion


def tamanos():
    print("              número  bytes")
    for n in (0, 1, 127, 128, 150, 16383, 16384, 2**28, 2**32 - 1,
              2**64 - 1):
        assert lee(varint(n)) == n
        print(f"{n:20}  {len(varint(n)):5}  {varint(n).hex(' ')}")


def negativos():
    print("número   como int32                     como sint32")
    for n in 1, -1, -2, 63, -64, 64, -500:
        assert deshace(zigzag(n)) == n
        print(f"{n:6}   {varint(n & 2**64 - 1).hex(' '):31}"
              f"{varint(zigzag(n)).hex(' ')}")


{"tamanos": tamanos, "negativos": negativos}[sys.argv[1]]()
