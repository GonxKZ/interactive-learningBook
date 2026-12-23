"""Un servidor web de archivos, con una petición por conexión."""

import socket
import sys
from pathlib import Path

SITIO = Path("sitio").resolve()
TIPOS = {".html": "text/html; charset=utf-8", ".txt": "text/plain; charset=utf-8"}
FRASES = {200: "OK", 400: "Bad Request", 404: "Not Found", 405: "Method Not Allowed"}


# region casos
def buscar(ruta, con_cuidado):
    """Qué contestar a esa ruta: un código y un archivo, o un código y nada."""
    archivo = Path(f"{SITIO}{ruta}")
    if con_cuidado and not archivo.resolve().is_relative_to(SITIO):
        return 404, None
    if archivo.is_dir():
        archivo = archivo / "index.html"
    return (200, archivo) if archivo.is_file() else (404, None)
# endregion casos


# region leer
def leer_peticion(conexion):
    datos = b""
    while b"\r\n\r\n" not in datos:
        trozo = conexion.recv(4096)
        if not trozo or len(datos) > 8192:
            return None
        datos += trozo
    primera, *_ = datos.decode("latin-1").split("\r\n")
    partes = primera.split(" ")
    return partes if len(partes) == 3 else None
# endregion leer


# region contestar
def contestar(conexion, codigo, archivo):
    cuerpo = archivo.read_bytes() if archivo else f"{codigo} {FRASES[codigo]}\n".encode()
    tipo = TIPOS.get(archivo.suffix if archivo else ".txt", "application/octet-stream")
    cabeza = (
        f"HTTP/1.1 {codigo} {FRASES[codigo]}\r\n"
        f"Content-Type: {tipo}\r\n"
        f"Content-Length: {len(cuerpo)}\r\n"
        + ("Allow: GET\r\n" if codigo == 405 else "")
        + "Connection: close\r\n\r\n"
    )
    conexion.sendall(cabeza.encode() + cuerpo)


def atender(conexion, con_cuidado):
    peticion = leer_peticion(conexion)
    if peticion is None:
        return contestar(conexion, 400, None)
    metodo, ruta, _ = peticion
    if metodo != "GET":
        return contestar(conexion, 405, None)
    return contestar(conexion, *buscar(ruta, con_cuidado))
# endregion contestar


if __name__ == "__main__":
    con_cuidado = "sin-cuidado" not in sys.argv
    with socket.create_server(("127.0.0.1", 8080)) as oido:
        while True:
            conexion, _ = oido.accept()
            with conexion:
                atender(conexion, con_cuidado)
