"""Las mismas partículas en cinco formatos."""

import sys
import zlib

import arrow
import capn
import flat
import proto
import texto
from particula import nube
from vista import Vista

FORMATOS = (("JSON", texto), ("Protobuf", proto), ("FlatBuffers", flat),
            ("Cap'n Proto", capn), ("Arrow", arrow))

MIL = nube(1000)
QUIETAS = [p._replace(x=0.0, y=0.0, vx=0.0, vy=0.0, edad=p.edad % 100)
           for p in MIL]


def ocupan():
    print("bytes de mil partículas, y si después se comprimen con zlib")
    print("               en marcha       paradas en el origen")
    for nombre, formato in FORMATOS:
        fila = [f"{nombre:12}"]
        for unas in MIL, QUIETAS:
            bytes_ = formato.nube(unas)
            fila += [f"{len(bytes_):7}", f"{len(zlib.compress(bytes_)):7} "]
        print(*fila)


def leer():
    print("para saber         la x de las mil         la x de la 900")
    print("               lecturas     líneas     lecturas     líneas")
    for nombre, formato in FORMATOS:
        fila = [f"{nombre:12}"]
        for cuales in range(1000), range(900, 901):
            vista = Vista(formato.nube(MIL))
            assert [*formato.x_de(vista, cuales)] == [MIL[i].x for i in cuales]
            fila += [f"{vista.lecturas:10} {len(vista.lineas):10} "]
        print(*fila)


if __name__ == "__main__":
    {"ocupan": ocupan, "leer": leer}[sys.argv[1]]()
