"""Dos páginas a la vez por una conexión: un curl de verdad las recompone."""

import socket
import subprocess
import sys
from pathlib import Path

from hpack import Tabla
from tramas import (
    ACUSE, DATA, FIN, FIN_DE_CABECERAS, HEADERS, PREFACIO, SETTINGS, bloque, poner, sacar,
)

PUERTO = 8080
PAGINAS = {"/larga": b"a" * 40, "/corta": b"b" * 15}
TROZO = 10


def recibir_peticiones(conexion, cuantas):
    """Los flujos y sus rutas, cuando ya han llegado todas."""
    tabla, pedidas, datos = Tabla(), {}, b""
    while len(datos) < len(PREFACIO):
        datos += conexion.recv(65536)
    datos = datos[len(PREFACIO) :]
    while len(pedidas) < cuantas:
        tramas, datos = sacar(datos)
        for tipo, banderas, flujo, carga in tramas:
            if tipo == SETTINGS and not banderas & ACUSE:
                conexion.sendall(poner(SETTINGS, ACUSE, 0))
            if tipo == HEADERS:
                cabeceras = [cabecera for cabecera, _ in tabla.leer(bloque(banderas, carga))]
                pedidas[flujo] = dict(cabeceras)[":path"]
        if len(pedidas) < cuantas:
            datos += conexion.recv(65536)
    return pedidas


# region por-turnos
def por_turnos(paginas):
    """Un trozo de cada una hasta que se acaben: (flujo, trozo, si es el último)."""
    quedan = dict(paginas)
    while quedan:
        for flujo in list(quedan):
            trozo, quedan[flujo] = quedan[flujo][:TROZO], quedan[flujo][TROZO:]
            yield flujo, trozo, not quedan[flujo]
            if not quedan[flujo]:
                del quedan[flujo]
# endregion por-turnos


def de_una_en_una(paginas):
    for flujo, pagina in paginas.items():
        for i in range(0, len(pagina), TROZO):
            yield flujo, pagina[i : i + TROZO], i + TROZO >= len(pagina)


orden = por_turnos if sys.argv[1] == "turnos" else de_una_en_una
with socket.create_server(("127.0.0.1", PUERTO)) as oido:
    orden_de_curl = ["curl", "-s", "-Z", "--http2-prior-knowledge"]
    for ruta in PAGINAS:
        orden_de_curl += [f"http://127.0.0.1:{PUERTO}{ruta}", "-o", f".{ruta}.txt"]
    curl = subprocess.Popen(orden_de_curl)
    conexion, _ = oido.accept()
    with conexion:
        conexion.sendall(poner(SETTINGS, 0, 0))
        pedidas = recibir_peticiones(conexion, len(PAGINAS))
        print("en la conexión:", ", ".join(f"flujo {f} pide {r}" for f, r in pedidas.items()))
        tabla = Tabla()
        for flujo in pedidas:
            conexion.sendall(poner(HEADERS, FIN_DE_CABECERAS, flujo, b"".join(tabla.escribir([(":status", "200")]))))
        van = 0
        for flujo, trozo, ultimo in orden({flujo: PAGINAS[ruta] for flujo, ruta in pedidas.items()}):
            trama = poner(DATA, FIN if ultimo else 0, flujo, trozo)
            van += len(trama)
            fin = f"  {pedidas[flujo]} está entera" if ultimo else ""
            print(f"  hasta el byte {van:3}  flujo {flujo}  {trozo.decode()}{fin}")
            conexion.sendall(trama)
        curl.wait()
for ruta in PAGINAS:
    print(f"{ruta[1:]}.txt  {Path(f'.{ruta}.txt').read_text()}")
