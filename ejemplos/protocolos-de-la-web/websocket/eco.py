"""Un servidor de eco que no acepta tramas sin máscara, y dos clientes que lo prueban."""

import socket
import threading

from websocket import CIERRE, NOMBRES, PING, PONG, TEXTO, poner, respuesta_a, sacar

PUERTO = 8080
ERROR_DE_PROTOCOLO, NORMAL = 1002, 1000


# region atender
def atender(conexion):
    llega = conexion.makefile("rb")
    cabeceras = {}
    llega.readline()
    while (renglon := llega.readline().decode().strip()):
        nombre, _, valor = renglon.partition(":")
        cabeceras[nombre.lower()] = valor.strip()
    conexion.sendall(
        "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
        f"Sec-WebSocket-Accept: {respuesta_a(cabeceras['sec-websocket-key'])}\r\n\r\n".encode()
    )
    while True:
        tipo, ultima, mascara, carga = sacar(llega.read)
        if not mascara:
            return conexion.sendall(poner(CIERRE, ERROR_DE_PROTOCOLO.to_bytes(2) + b"sin mascara"))
        if tipo == CIERRE:
            return conexion.sendall(poner(CIERRE, carga))
        if tipo == PING:
            conexion.sendall(poner(PONG, carga))
        elif tipo != PONG:
            conexion.sendall(poner(tipo, carga, ultima=ultima))
# endregion atender


def servir(oido, cuantos):
    for _ in range(cuantos):
        conexion, _ = oido.accept()
        with conexion:
            atender(conexion)


def cliente(mascara):
    with socket.create_connection(("127.0.0.1", PUERTO)) as conexion:
        conexion.sendall(
            b"GET / HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
            b"Sec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n"
        )
        llega = conexion.makefile("rb")
        while llega.readline().strip():
            pass
        for tipo, carga in ((TEXTO, b"hola"), (PING, b"?"), (CIERRE, NORMAL.to_bytes(2))):
            conexion.sendall(poner(tipo, carga, mascara))
            suyo, _, _, vuelve = sacar(llega.read)
            if suyo == CIERRE:
                print(f"  cierre {int.from_bytes(vuelve[:2])} {vuelve[2:].decode()}".rstrip())
                return
            print(f"  {NOMBRES[suyo]} {vuelve.decode()!r}")


with socket.create_server(("127.0.0.1", PUERTO)) as oido:
    hilo = threading.Thread(target=servir, args=(oido, 2))
    hilo.start()
    print("con máscara")
    cliente(bytes([1, 2, 3, 4]))
    print("sin máscara")
    cliente(b"")
    hilo.join()
