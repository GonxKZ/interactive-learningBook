"""Protobuf, sin su biblioteca."""

import struct

from particula import UNA
from vista import Vista, pinta

VARINT, I64, LEN, I32 = 0, 1, 2, 5


# region: varint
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


# region: escribe
def campo(numero, tipo, valor):
    """La etiqueta, que es el número del campo y el tipo, y el valor."""
    return varint(numero << 3 | tipo) + valor


def particula(p):
    """Lo que vale cero no se escribe."""
    trozos = [campo(1, VARINT, varint(p.id)) if p.id else b""]
    for numero, valor in enumerate((p.x, p.y, p.vx, p.vy), start=2):
        if valor:
            trozos.append(campo(numero, I32, struct.pack("<f", valor)))
    if p.color:
        trozos.append(campo(6, I32, struct.pack("<I", p.color)))
    if p.edad:
        trozos.append(campo(7, VARINT, varint(p.edad)))
    return b"".join(trozos)


def nube(particulas):
    """Un campo que se repite, con lo que ocupa cada partícula delante."""
    cuerpos = map(particula, particulas)
    return b"".join(campo(1, LEN, varint(len(c)) + c) for c in cuerpos)
# endregion


# region: lee
def lee_varint(vista, sitio):
    valor = puesto = 0
    while True:
        byte = vista.lee("<B", sitio)
        sitio += 1
        valor |= (byte & 0x7F) << puesto
        puesto += 7
        if byte < 0x80:
            return valor, sitio


def campos(vista, sitio, fin):
    """Da el número, el tipo y el sitio del valor de cada campo. Para
    pasar al siguiente basta con el tipo."""
    while sitio < fin:
        etiqueta, sitio = lee_varint(vista, sitio)
        numero, tipo = etiqueta >> 3, etiqueta & 7
        yield numero, tipo, sitio
        if tipo == VARINT:
            _, sitio = lee_varint(vista, sitio)
        elif tipo == LEN:
            largo, sitio = lee_varint(vista, sitio)
            sitio += largo
        else:
            sitio += {I32: 4, I64: 8}[tipo]
# endregion


def x_de(vista, cuales):
    todas = campos(vista, 0, len(vista.bytes))
    for i, (_, _, sitio) in zip(range(cuales.stop), todas):
        if i in cuales:
            largo, dentro = lee_varint(vista, sitio)
            x = 0.0
            for numero, _, valor in campos(vista, dentro, dentro + largo):
                if numero == 2:
                    x = vista.lee("<f", valor)
            yield x


if __name__ == "__main__":
    bytes_ = particula(UNA)
    pinta(bytes_, [
        (1, "campo 1, varint"), (1, "id = 7"),
        (1, "campo 2, 4 bytes"), (4, "x = 1.5"),
        (1, "campo 3, 4 bytes"), (4, "y = -2.25"),
        (1, "campo 4, 4 bytes"), (4, "vx = 0.5"),
        (1, "campo 6, 4 bytes"), (4, "color"),
        (1, "campo 7, varint"), (2, "edad = 300")])
    print(len(bytes_), "bytes")
