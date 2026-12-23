"""Qué se puede meter en medio de un mensaje partido, según un curl de verdad."""

import socket
import subprocess
import sys

from websocket import CONTINUACION, NOMBRES, PING, TEXTO, poner, respuesta_a, sacar

PUERTO = 8080

# region casos
CASOS = {
    "un ping": [
        poner(TEXTO, b"buenas ", ultima=False),
        poner(PING, b"sigues?"),
        poner(CONTINUACION, b"tardes"),
    ],
    "otro mensaje": [
        poner(TEXTO, b"buenas ", ultima=False),
        poner(TEXTO, b"urgente"),
        poner(CONTINUACION, b"tardes"),
    ],
}
# endregion casos


def probar(tramas, puerto):
    with socket.create_server(("127.0.0.1", puerto)) as oido:
        curl = subprocess.Popen(
            ["curl", "-sS", "-N", "--max-time", "2", f"ws://127.0.0.1:{puerto}/canal"],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        conexion, _ = oido.accept()
        with conexion, conexion.makefile("rb") as llega:
            clave = ""
            while (renglon := llega.readline().decode().strip()):
                if renglon.startswith("Sec-WebSocket-Key"):
                    clave = renglon.split(": ")[1]
            conexion.sendall(
                "HTTP/1.1 101 Switching Protocols\r\n"
                "Upgrade: websocket\r\nConnection: Upgrade\r\n"
                f"Sec-WebSocket-Accept: {respuesta_a(clave)}\r\n\r\n".encode()
            )
            for trama in tramas:
                print("  servidor ", trama.hex(" "))
                conexion.sendall(trama)
            if tramas[1][0] & 0x0F == PING:
                tipo, _, _, carga = sacar(llega.read)
                print(f"  curl contesta un {NOMBRES[tipo]} que dice {carga.decode()!r}")
        salida, quejas = curl.communicate()
        print(f"  curl escribe {salida.decode()!r} {quejas.decode().strip()}".rstrip())


for numero, (nombre, tramas) in enumerate(CASOS.items()):
    print(f"en medio, {nombre}")
    probar(tramas, PUERTO + numero)
