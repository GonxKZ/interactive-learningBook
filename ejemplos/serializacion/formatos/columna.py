"""Una columna de un lote de Arrow, usada donde está."""

from arrow import COLUMNAS, lotes, nube, referencia
from particula import nube as varias
from vista import Vista


# region: columna
def columna(bytes_, nombre):
    """No copia nada. Es una ventana a esos mismos bytes, que se leen como
    números de cuatro."""
    cual = [n for n, _ in COLUMNAS].index(nombre)
    vista = Vista(bytes_)
    descripcion, cuerpo = next(lotes(vista))
    bufer = referencia(vista, descripcion, 2) + 4 + 16 * (2 * cual + 1)
    empieza = cuerpo + vista.lee("<q", bufer)
    largo = vista.lee("<q", bufer + 8)
    return memoryview(bytes_)[empieza:empieza + largo].cast(COLUMNAS[cual][1])
# endregion


lote = nube(varias(1000))
x = columna(lote, "x")
print(f"{len(x)} valores. El 900 es {x[900]}, y suman {sum(x)}")
print("¿son los bytes del lote?", "sí" if x.obj is lote else "no")
