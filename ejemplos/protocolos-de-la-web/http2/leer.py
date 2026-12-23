"""Lo que Chrome 159 mandó por una conexión de HTTP/2, trama a trama.

chrome.txt son los bytes que recibió el servidor, ya descifrados.
"""

import sys
from pathlib import Path

from hpack import Tabla
from tramas import (
    HEADERS, PREFACIO, PRIORIDAD, SETTINGS, WINDOW_UPDATE, ajustes, bloque, marcas, nombre, sacar,
)

datos = bytes.fromhex(Path("chrome.txt").read_text())
tramas, sobra = sacar(datos.removeprefix(PREFACIO))
assert not sobra


def en_http1(cabeceras):
    """Los bytes que habría ocupado la misma petición en HTTP/1.1."""
    claves = dict(cabeceras)
    primera = len(f"{claves[':method']} {claves[':path']} HTTP/1.1\r\n")
    maquina = len(f"Host: {claves[':authority']}\r\n")
    demas = sum(len(f"{clave}: {valor}\r\n") for clave, valor in cabeceras if clave[0] != ":")
    return primera + maquina + demas + 2


# region recorrer
def recorrer(tramas):
    """Las tramas en orden, con las cabeceras de las que las llevan."""
    tabla = Tabla()
    for tipo, banderas, flujo, carga in tramas:
        if tipo == HEADERS:
            yield tipo, banderas, flujo, carga, tabla.leer(bloque(banderas, carga))
        else:
            yield tipo, banderas, flujo, carga, []
# endregion recorrer


if sys.argv[1] == "tramas":
    for tipo, banderas, flujo, carga, cabeceras in recorrer(tramas):
        que = dict(cabecera for cabecera, _ in cabeceras).get(":path", "")
        print(f"{nombre(tipo):13} flujo {flujo:2} {len(carga):4} bytes  {marcas(tipo, banderas)}  {que}".rstrip())
        if tipo == SETTINGS:
            for ajuste, valor in ajustes(carga):
                print(f"                {ajuste} = {valor}")
        if tipo == WINDOW_UPDATE:
            print(f"                {int.from_bytes(carga):+}")

if sys.argv[1] == "cabeceras":
    pedidas = [(flujo, carga, cabeceras) for tipo, _, flujo, carga, cabeceras in recorrer(tramas) if tipo == HEADERS]
    elegidas = [pedidas[int(cual)] for cual in sys.argv[2:]]
    for flujo, _, cabeceras in elegidas:
        print(f"flujo {flujo}")
        for (clave, valor), octetos in cabeceras:
            corto = octetos.hex(" ") if len(octetos) < 7 else f"{octetos[:4].hex(' ')} ..."
            print(f"  {len(octetos):3}  {corto:18} {clave}: {valor if len(valor) < 40 else valor[:36] + '...'}")

if sys.argv[1] == "comparar":
    print("flujo  en HTTP/1.1  en HTTP/2")
    suma1 = suma2 = 0
    for tipo, _, flujo, carga, cabeceras in recorrer(tramas):
        if tipo != HEADERS:
            continue
        uno, dos = en_http1([cabecera for cabecera, _ in cabeceras]), 9 + len(carga)
        suma1, suma2 = suma1 + uno, suma2 + dos
        print(f"{flujo:5}  {uno:11}  {dos:9}  {dict(c for c, _ in cabeceras)[':path']}")
    print(f"       {suma1:11}  {suma2:9}  {100 * (1 - suma2 / suma1):.0f} % menos")
