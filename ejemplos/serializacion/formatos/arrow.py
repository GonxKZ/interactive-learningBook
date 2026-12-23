"""Un lote de partículas en el formato de Arrow, sin su biblioteca. Lo
que describe los datos va en FlatBuffers, y usa el constructor de antes."""

import struct

from flat import Constructor, lee_campo, sigue
from particula import UNA, nube as varias

COLUMNAS = (("id", "I"), ("x", "f"), ("y", "f"), ("vx", "f"),
            ("vy", "f"), ("color", "I"), ("edad", "I"))
ENTERO, FLOTANTE = 2, 3                 # números de `Schema.fbs`
ESQUEMA, LOTE = 1, 3                    # y de `Message.fbs`


# region: mensaje
def mensaje(metadatos, cuerpo=b""):
    """La marca, cuánto ocupan los metadatos con su relleno, ellos, y el
    cuerpo, que ya viene en múltiplos de 8."""
    metadatos += bytes(-len(metadatos) % 8)
    largo = struct.pack("<i", len(metadatos))
    return b"\xff\xff\xff\xff" + largo + metadatos + cuerpo
# endregion


# region: columnas
def columnas(particulas):
    """Todas las id, después todas las x… Cada columna empieza en un
    múltiplo de 8. Los sitios se apuntan para la descripción."""
    cuerpo, sitios = b"", []
    for (_, letra), valores in zip(COLUMNAS, zip(*particulas)):
        datos = struct.pack(f"<{len(valores)}{letra}", *valores)
        sitios.append((len(cuerpo), 0))     # no hay mapa, no falta nada
        sitios.append((len(cuerpo), len(datos)))
        cuerpo += datos + bytes(-len(datos) % 8)
    return cuerpo, sitios
# endregion


def cabecera(c, clase, contenido, cuerpo=0):
    return c.termina(c.tabla([("<h", 4, 0), ("<B", clase, 0),
                              ("ref", contenido, None),
                              ("<q", cuerpo, 0)]), 8)


def esquema():
    c, campos = Constructor(), []
    for nombre, letra in COLUMNAS:
        hijos = c.referencias([])
        if letra == "f":
            clase, tipo = FLOTANTE, c.tabla([("<h", 1, 0)])
        else:
            clase, tipo = ENTERO, c.tabla([("<i", 32, 0), ("<B", 0, 0)])
        texto = c.texto(nombre)
        campos.append(c.tabla([
            ("ref", texto, None), ("<B", 0, 0), ("<B", clase, 0),
            ("ref", tipo, None), ("ref", None, None), ("ref", hijos, None)]))
    lista = c.referencias(campos)
    return cabecera(c, ESQUEMA, c.tabla([("<h", 0, 0), ("ref", lista, None)]))


def lote(particulas):
    cuerpo, sitios = columnas(particulas)
    n, c = len(particulas), Constructor()
    buferes = c.vector("<qq", sitios, 8)
    nodos = c.vector("<qq", [(n, 0)] * len(COLUMNAS), 8)
    tabla = c.tabla([("<q", n, 0), ("ref", nodos, None),
                     ("ref", buferes, None)])
    return cabecera(c, LOTE, tabla, len(cuerpo)), cuerpo


def nube(particulas):
    """El esquema una vez, los lotes que haga falta, y el final."""
    return (mensaje(esquema()) + mensaje(*lote(particulas))
            + b"\xff\xff\xff\xff\0\0\0\0")


def referencia(vista, tabla, cual):
    """Un campo que es un desplazamiento, ya seguido."""
    vtable = tabla - vista.lee("<i", tabla)
    donde = tabla + vista.lee("<H", vtable + 4 + 2 * cual)
    return sigue(vista, donde)


# region: lee
def lotes(vista):
    """Da el sitio de la descripción de cada lote y el de su cuerpo."""
    sitio = 0
    while (largo := vista.lee("<i", sitio + 4)) > 0:
        raiz = sigue(vista, sitio + 8)
        cuerpo = sitio + 8 + largo
        if lee_campo(vista, raiz, 1, "<B", 0) == LOTE:
            yield referencia(vista, raiz, 2), cuerpo
        sitio = cuerpo + lee_campo(vista, raiz, 3, "<q", 0)


def x_de(vista, cuales):
    """Aquí solo hay un lote. La x está en su cuarto búfer."""
    descripcion, cuerpo = next(lotes(vista))
    buferes = referencia(vista, descripcion, 2) + 4
    x = cuerpo + vista.lee("<q", buferes + 16 * 3)
    for i in cuales:
        yield vista.lee("<f", x + 4 * i)
# endregion


if __name__ == "__main__":
    tres = [UNA, *varias(3)[1:]]
    datos, cuerpo = lote(tres)
    todo = nube(tres)
    segundo = len(mensaje(esquema()))
    for sitio, que in ((0, "la marca"), (4, "el esquema ocupa"),
                       (segundo, "la marca del lote"),
                       (segundo + 4, "su descripción ocupa")):
        trozo = todo[sitio:sitio + 4]
        largo = struct.unpack("<i", trozo)[0]
        print(f"{sitio:4}  {trozo.hex(' ')}  {que}",
              largo if largo > 0 else "")
    aqui = segundo + len(mensaje(datos))
    print("\n      el cuerpo, con tres partículas")
    for i, (nombre, _) in enumerate(COLUMNAS):
        trozo = cuerpo[16 * i:16 * i + 16]
        print(f"{aqui + 16 * i:4}  {trozo.hex(' ', 4)}  {nombre}")
    print(f"\n{len(todo)} bytes")
