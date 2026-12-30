"""FlatBuffers, sin su biblioteca."""

import struct

from particula import UNA
from vista import Vista, pinta


# region: constructor
class Constructor:
    """Escribe de atrás adelante. Los sitios se cuentan desde el final,
    que es lo único que no se mueve mientras se añaden cosas delante."""

    def __init__(self):
        self.bytes = b""
        self.tablas_de_sitios = []

    def pon(self, formato, valor):
        self.alinea(struct.calcsize(formato))
        self.bytes = struct.pack(formato, valor) + self.bytes
        return len(self.bytes)

    def alinea(self, cuanto, lo_que_viene=0):
        """Rellena para que, con lo que viene, quede en un múltiplo."""
        falta = -(len(self.bytes) + lo_que_viene) % cuanto
        self.bytes = bytes(falta) + self.bytes

    def apunta_a(self, destino):
        """Desde aquí hasta allí, siempre hacia delante."""
        self.alinea(4)
        return self.pon("<I", len(self.bytes) + 4 - destino)
# endregion

    # region: tabla
    def tabla(self, campos):
        """`campos` son el formato, el valor y el valor por defecto de
        cada uno. Un formato «ref» es un sitio ya escrito."""
        fin, sitios = len(self.bytes), []
        for formato, valor, defecto in reversed(campos):
            if valor == defecto:
                sitios.append(0)
            elif formato == "ref":
                sitios.append(self.apunta_a(valor))
            else:
                sitios.append(self.pon(formato, valor))
        tabla = self.pon("<i", 0)
        sitios.reverse()
        while sitios and sitios[-1] == 0:
            sitios.pop()                # los últimos, si faltan, ni salen
        entradas = [4 + 2 * len(sitios), tabla - fin,
                    *(tabla - s if s else 0 for s in sitios)]
        vtable = struct.pack(f"<{len(entradas)}H", *entradas)
        for otra in self.tablas_de_sitios:
            if self.desde(otra).startswith(vtable):
                break                   # ya hay una igual
        else:
            self.bytes = vtable + self.bytes
            otra = len(self.bytes)
            self.tablas_de_sitios.append(otra)
        # Lo que hay que restar al sitio de la tabla para llegar a ella.
        self.cambia(tabla, struct.pack("<i", otra - tabla))
        return tabla
    # endregion

    def desde(self, sitio):
        return self.bytes[len(self.bytes) - sitio:]

    def cambia(self, sitio, nuevo):
        i = len(self.bytes) - sitio
        self.bytes = self.bytes[:i] + nuevo + self.bytes[i + len(nuevo):]

    def vector(self, formato, elementos, alinea=4):
        """Primero el último. Delante de todos, cuántos son."""
        ocupan = struct.calcsize(formato) * len(elementos)
        self.alinea(max(4, alinea), ocupan)
        for elemento in reversed(elementos):
            self.bytes = struct.pack(formato, *elemento) + self.bytes
        return self.pon("<I", len(elementos))

    def referencias(self, sitios):
        self.alinea(4, 4 * len(sitios))
        for sitio in reversed(sitios):
            self.apunta_a(sitio)
        return self.pon("<I", len(sitios))

    def texto(self, letras):
        b = letras.encode() + b"\0"
        self.alinea(4, len(b))
        self.bytes = b + self.bytes
        return self.pon("<I", len(b) - 1)

    def termina(self, raiz, cuanto=4):
        self.alinea(cuanto, 4)
        self.apunta_a(raiz)
        return self.bytes


def una(c, p, *otros):
    return c.tabla([("<I", p.id, 0), ("<f", p.x, 0), ("<f", p.y, 0),
                    ("<f", p.vx, 0), ("<f", p.vy, 0),
                    ("<I", p.color, 0), ("<I", p.edad, 0), *otros])


def particula(p):
    c = Constructor()
    return c.termina(una(c, p))


def nube(particulas):
    c = Constructor()
    sitios = [una(c, p) for p in reversed(particulas)]
    vector = c.referencias(sitios[::-1])
    return c.termina(c.tabla([("ref", vector, None)]))


# region: lee
def sigue(vista, sitio):
    """Los desplazamientos se cuentan desde donde están escritos."""
    return sitio + vista.lee("<I", sitio)


def lee_campo(vista, tabla, cual, formato, defecto):
    """`cual` es el puesto del campo en el esquema, contando desde 0."""
    vtable = tabla - vista.lee("<i", tabla)
    entrada = 4 + 2 * cual
    if entrada >= vista.lee("<H", vtable):
        return defecto              # quien lo escribió no lo conocía
    donde = vista.lee("<H", vtable + entrada)
    if donde == 0:
        return defecto              # lo conocía, y no lo puso
    return vista.lee(formato, tabla + donde)
# endregion


def x_de(vista, cuales):
    raiz = sigue(vista, 0)
    vtable = raiz - vista.lee("<i", raiz)
    vector = sigue(vista, raiz + vista.lee("<H", vtable + 4))
    for i in cuales:
        tabla = sigue(vista, vector + 4 + 4 * i)
        yield lee_campo(vista, tabla, 1, "<f", 0.0)


if __name__ == "__main__":
    bytes_ = particula(UNA)
    pinta(bytes_, [
        (4, "la raíz está 24 más allá"), (2, "relleno"),
        (2, "vtable, que ocupa 18"), (2, "la tabla ocupa 28"),
        (2, "id, a 4 de la tabla"), (2, "x, a 8"), (2, "y, a 12"),
        (2, "vx, a 16"), (2, "vy, no está"), (2, "color, a 20"),
        (2, "edad, a 24"),
        (4, "la tabla. Su vtable, 18 antes"),
        (4, "id = 7"), (4, "x = 1.5"), (4, "y = -2.25"),
        (4, "vx = 0.5"), (4, "color"), (4, "edad = 300")])
    print(len(bytes_), "bytes")
