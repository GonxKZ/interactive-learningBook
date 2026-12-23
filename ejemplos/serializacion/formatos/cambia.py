"""Cambiar un número en un mensaje ya escrito, sin volver a escribirlo."""

import struct

import arrow
import capn
import flat
import proto
from particula import UNA
from vista import Vista


# region: proto
def en_proto(bytes_, numero, valor):
    """Vale si el campo está y lo nuevo ocupa lo mismo que lo viejo."""
    for otro, tipo, sitio in proto.campos(Vista(bytes_), 0, len(bytes_)):
        if otro == numero:
            if tipo == proto.VARINT:
                _, fin = proto.lee_varint(Vista(bytes_), sitio)
                nuevo = proto.varint(valor)
                if len(nuevo) != fin - sitio:
                    return "ocupa distinto"
            else:
                nuevo = struct.pack("<f", valor)
            return bytes_[:sitio] + nuevo + bytes_[sitio + len(nuevo):]
    return "no está"
# endregion


# region: flat
def en_flat(bytes_, cual, valor, formato):
    """Vale si el campo está. Todos los números tienen un tamaño fijo."""
    vista = Vista(bytes_)
    tabla = flat.sigue(vista, 0)
    vtable = tabla - vista.lee("<i", tabla)
    donde = vista.lee("<H", vtable + 4 + 2 * cual)
    if donde == 0:
        return "no está"
    return pon(bytes_, tabla + donde, formato, valor)
# endregion


def pon(bytes_, sitio, formato, valor):
    nuevo = struct.pack(formato, valor)
    return bytes_[:sitio] + nuevo + bytes_[sitio + len(nuevo):]


def en_capn(bytes_, cual, valor, formato):
    return pon(bytes_, 16 + 4 * cual, formato, valor)


def en_arrow(bytes_, cual, valor, formato):
    vista = Vista(bytes_)
    descripcion, cuerpo = next(arrow.lotes(vista))
    buferes = arrow.referencia(vista, descripcion, 2) + 4
    sitio = vista.lee("<q", buferes + 16 * (2 * cual + 1))
    return pon(bytes_, cuerpo + sitio, formato, valor)


if __name__ == "__main__":
    cambios = (("edad 300 → 301", "edad", 301), ("edad 300 → 5", "edad", 5),
               ("vy     0 → 1.5", "vy", 1.5))
    print(" " * 14, *(f"{que:16}" for que, _, _ in cambios))
    for nombre, formato, cambia in (
            ("Protobuf", proto, lambda b, i, v, f: en_proto(b, i + 1, v)),
            ("FlatBuffers", flat, en_flat), ("Cap'n Proto", capn, en_capn),
            ("Arrow", arrow, en_arrow)):
        una = getattr(formato, "particula", lambda p: arrow.nube([p]))
        fila = [f"{nombre:14}"]
        for _, campo, valor in cambios:
            i = UNA._fields.index(campo)
            f = "<f" if campo == "vy" else "<I"
            sale = cambia(una(UNA), i, valor, f)
            if isinstance(sale, bytes):
                bien = sale == una(UNA._replace(**{campo: valor}))
                sale = "se puede" if bien else "sale otra cosa"
            fila.append(f"{sale:16}")
        print(*fila)
