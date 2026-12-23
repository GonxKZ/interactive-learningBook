"""Un servidor que contesta siempre lo mismo y enseña lo que llega por la conexión."""

import socket
import subprocess
import sys

PUERTO = 8080


def enseñar(datos):
    donde = 0
    for renglon in datos.splitlines(keepends=True):
        print(f"{donde:4}  {renglon.decode().encode('unicode_escape').decode()}")
        donde += len(renglon)
    print(f"{donde:4}  bytes en total")


RESPUESTAS = {
    "entera": b"HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nhola\n",
    # region trozos
    "trozos": b"HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n"
    b"6\r\nprimer\r\n"
    b"d\r\n y otro trozo\r\n"
    b"0\r\n\r\n",
    # endregion trozos
}

respuesta, *orden = sys.argv[1:]
with socket.create_server(("127.0.0.1", PUERTO)) as oido:
    curl = subprocess.Popen(
        ["curl", "-s", *orden, f"http://127.0.0.1:{PUERTO}/notas/hoy"],
        stdout=subprocess.PIPE,
    )
    conexion, _ = oido.accept()
    with conexion:
        print("llega")
        enseñar(conexion.recv(65536))
        conexion.sendall(RESPUESTAS[respuesta])
        print("sale")
        enseñar(RESPUESTAS[respuesta])
        print("curl escribe", curl.communicate()[0])
