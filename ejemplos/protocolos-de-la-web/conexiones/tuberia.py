"""Tres peticiones en un solo envío, y un servidor que las prepara a la vez."""

import socket
import threading
import time

TARDAN = {"/lenta": 0.30, "/media": 0.15, "/corta": 0.0}
APUNTES = []


def preparar(ruta, listas):
    time.sleep(TARDAN[ruta])
    APUNTES.append(f"servidor: {ruta} está lista")
    listas[ruta].set()


def servir(oido):
    conexion, _ = oido.accept()
    with conexion:
        peticiones = conexion.recv(4096).decode().split("\r\n\r\n")[:-1]
        rutas = [peticion.split(" ")[1] for peticion in peticiones]
        APUNTES.append(f"servidor: en una lectura llegan {len(rutas)} peticiones")
        listas = {ruta: threading.Event() for ruta in rutas}
        for ruta in rutas:
            threading.Thread(target=preparar, args=(ruta, listas)).start()
        # region en-orden
        for ruta in rutas:
            listas[ruta].wait()
            cuerpo = ruta.encode()
            conexion.sendall(b"HTTP/1.1 200 OK\r\nContent-Length: %d\r\n\r\n%b" % (len(cuerpo), cuerpo))
        # endregion en-orden


with socket.create_server(("127.0.0.1", 8080)) as oido:
    threading.Thread(target=servir, args=(oido,)).start()
    with socket.create_connection(("127.0.0.1", 8080)) as cliente:
        cliente.sendall(
            b"".join(f"GET {ruta} HTTP/1.1\r\nHost: x\r\n\r\n".encode() for ruta in TARDAN)
        )
        llegado = b""
        while llegado.count(b"HTTP/1.1") < 3 or not llegado.endswith(b"/corta"):
            llegado += cliente.recv(4096)
    for respuesta in llegado.split(b"\r\n\r\n")[1:]:
        APUNTES.append(f"cliente:  llega {respuesta.split(b'HTTP')[0].decode()}")
print("\n".join(APUNTES))
