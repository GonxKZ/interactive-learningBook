"""Cuántas conexiones abre curl para tres peticiones, según lo que diga el servidor."""

import socket
import subprocess
import threading

RUTAS = ["/uno", "/dos", "/tres"]


def atender(conexion, cerrar, apuntes):
    pendiente = b""
    while True:
        while b"\r\n\r\n" not in pendiente:
            trozo = conexion.recv(4096)
            if not trozo:
                return
            pendiente += trozo
        peticion, _, pendiente = pendiente.partition(b"\r\n\r\n")
        apuntes.append(peticion.decode().split(" ")[1])
        despedida = b"Connection: close\r\n" if cerrar else b""
        conexion.sendall(b"HTTP/1.1 200 OK\r\nContent-Length: 1\r\n" + despedida + b"\r\n.")
        if cerrar:
            return


def probar(cerrar, puerto):
    por_conexion = []
    with socket.create_server(("127.0.0.1", puerto)) as oido:

        def oir():
            while sum(map(len, por_conexion)) < len(RUTAS):
                conexion, _ = oido.accept()
                por_conexion.append([])
                with conexion:
                    atender(conexion, cerrar, por_conexion[-1])

        hilo = threading.Thread(target=oir)
        hilo.start()
        subprocess.run(
            ["curl", "-s", *(f"http://127.0.0.1:{puerto}{ruta}" for ruta in RUTAS)],
            stdout=subprocess.DEVNULL,
            check=True,
        )
        hilo.join()
    return por_conexion


for cerrar, puerto in ((True, 8081), (False, 8082)):
    por_conexion = probar(cerrar, puerto)
    print("el servidor cierra al contestar:" if cerrar else "el servidor deja la conexión abierta:")
    for numero, rutas in enumerate(por_conexion, 1):
        print(f"  conexión {numero}: {', '.join(rutas)}")
