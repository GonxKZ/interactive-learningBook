"""Cap'n Proto, sin su biblioteca."""

import struct

from particula import UNA
from vista import Vista, pinta

FORMATO = "<IffffII4x"          # cuatro palabras de 8 bytes


# region: puntero
def puntero(salto, datos, punteros):
    """A una estructura: cuántas palabras hay que saltar, contadas desde
    el final del puntero, y cuántas ocupa cada una de sus dos partes."""
    return struct.pack("<iHH", salto << 2, datos, punteros)


def lee_puntero(vista, sitio):
    bits = vista.lee("<Q", sitio)
    salto = vista.lee("<i", sitio) >> 2
    return bits & 3, sitio + 8 + 8 * salto, bits >> 32 & 0xFFFF, bits >> 48
# endregion


def sobre(segmento):
    """Lo que va delante si se manda por un flujo de bytes: cuántos
    segmentos hay menos uno, y cuántas palabras tiene cada uno."""
    return struct.pack("<II", 0, len(segmento) // 8) + segmento


def particula(p):
    return sobre(puntero(0, 4, 0) + struct.pack(FORMATO, *p))


def nube(particulas):
    """La raíz es una estructura que solo tiene una lista."""
    n = len(particulas)
    lista = struct.pack("<iI", 0 << 2 | 1, 4 * n << 3 | 7)
    cabecera = puntero(n, 4, 0)     # aquí el salto dice cuántas hay
    cuerpo = b"".join(struct.pack(FORMATO, *p) for p in particulas)
    return sobre(puntero(0, 0, 1) + lista + cabecera + cuerpo)


def x_de(vista, cuales):
    _, raiz, datos, _ = lee_puntero(vista, 8)
    lista = raiz + 8 * datos
    primera = lista + 8 + 8 * (vista.lee("<i", lista) >> 2) + 8
    ocupa = vista.lee("<I", primera - 4)  # palabras de datos y punteros
    paso = 8 * ((ocupa & 0xFFFF) + (ocupa >> 16))
    for i in cuales:
        yield vista.lee("<f", primera + paso * i + 4)


# region: empaqueta
def empaqueta(bytes_):
    """Cada palabra se cambia por un byte que dice cuáles de los suyos no
    son cero, y esos detrás."""
    sale, i = bytearray(), 0
    while i < len(bytes_):
        palabra = bytes_[i:i + 8]
        i += 8
        sale.append(sum(1 << j for j, b in enumerate(palabra) if b))
        sale += palabra.replace(b"\0", b"")
        if sum(palabra) == 0:           # y cuántas más son todo ceros
            seguidas = 0
            while seguidas < 255 and bytes_[i:i + 8] == bytes(8):
                seguidas, i = seguidas + 1, i + 8
            sale.append(seguidas)
        elif 0 not in palabra:          # y cuántas van tal cual
            j = i
            while (j - i < 255 * 8 and j < len(bytes_)
                   and bytes_[j:j + 8].count(0) < 2):
                j += 8
            sale.append((j - i) // 8)
            sale += bytes_[i:j]
            i = j
    return bytes(sale)
# endregion


def desempaqueta(bytes_):
    sale, i = bytearray(), 0
    while i < len(bytes_):
        marca, i = bytes_[i], i + 1
        for j in range(8):
            if marca >> j & 1:
                sale.append(bytes_[i])
                i += 1
            else:
                sale.append(0)
        if marca == 0:
            sale += bytes(8 * bytes_[i])
            i += 1
        elif marca == 0xFF:
            largo = 8 * bytes_[i]
            sale += bytes_[i + 1:i + 1 + largo]
            i += 1 + largo
    return bytes(sale)


if __name__ == "__main__":
    bytes_ = particula(UNA)
    pinta(bytes_, [
        (4, "un segmento"), (4, "de 5 palabras"),
        (4, "a una estructura, justo detrás"), (2, "4 palabras de datos"),
        (2, "ningún puntero"),
        (4, "id = 7"), (4, "x = 1.5"), (4, "y = -2.25"), (4, "vx = 0.5"),
        (4, "vy = 0.0"), (4, "color"), (4, "edad = 300"), (4, "relleno")])
    print(len(bytes_), "bytes")
    corto = empaqueta(bytes_)
    assert desempaqueta(corto) == bytes_
    print("\nempaquetado:", len(corto), "bytes")
    print(corto.hex(" "))
