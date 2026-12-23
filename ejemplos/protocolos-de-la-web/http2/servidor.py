"""Contesta por HTTP/2 a un curl de verdad y enseña cada trama que pasa."""

import socket
import subprocess

from hpack import Tabla
from tramas import (
    ACUSE, DATA, FIN, FIN_DE_CABECERAS, HEADERS, PREFACIO, SETTINGS,
    WINDOW_UPDATE, ajustes, bloque, marcas, nombre, poner, sacar,
)

PUERTO = 8080
PAGINAS = {"/": b"hola\n", "/otra": b"y otra\n"}


def contar(quien, tipo, banderas, flujo, carga):
    cabeza = poner(tipo, banderas, flujo, carga)[:9].hex(" ")
    print(f"{quien} {cabeza}  {nombre(tipo):13} flujo {flujo}  {len(carga):3} bytes  "
          f"{marcas(tipo, banderas)}".rstrip())


# region servir
def servir(conexion, cuantas):
    suyas, mias = Tabla(), Tabla()

    def enviar(tipo, banderas, flujo, carga=b""):
        contar("servidor", tipo, banderas, flujo, carga)
        conexion.sendall(poner(tipo, banderas, flujo, carga))

    datos = conexion.recv(65536)
    assert datos.startswith(PREFACIO)
    print(f"curl     {PREFACIO!r}")
    datos = datos[len(PREFACIO) :]
    enviar(SETTINGS, 0, 0)
    while cuantas:
        tramas, datos = sacar(datos)
        for tipo, banderas, flujo, carga in tramas:
            contar("curl    ", tipo, banderas, flujo, carga)
            if tipo == SETTINGS and not banderas & ACUSE:
                for ajuste, valor in ajustes(carga):
                    print(f"             {ajuste} = {valor}")
                enviar(SETTINGS, ACUSE, 0)
            if tipo == HEADERS:
                pedidas = suyas.leer(bloque(banderas, carga))
                for (clave, valor), octetos in pedidas:
                    print(f"             {clave}: {valor}   [{octetos.hex(' ')}]")
                pagina = PAGINAS[dict(cabecera for cabecera, _ in pedidas)[":path"]]
                respuesta = [(":status", "200"), ("content-length", str(len(pagina)))]
                enviar(HEADERS, FIN_DE_CABECERAS, flujo, b"".join(mias.escribir(respuesta)))
                enviar(DATA, FIN, flujo, pagina)
                cuantas -= 1
        datos += conexion.recv(65536) if cuantas else b""
# endregion servir


with socket.create_server(("127.0.0.1", PUERTO)) as oido:
    rutas = [f"http://127.0.0.1:{PUERTO}{ruta}" for ruta in PAGINAS]
    curl = subprocess.Popen(
        ["curl", "-s", "--http2-prior-knowledge", *rutas], stdout=subprocess.PIPE
    )
    conexion, _ = oido.accept()
    with conexion:
        servir(conexion, len(PAGINAS))
        texto = curl.communicate()[0].decode()
print(f"curl ha escrito {texto!r}")
