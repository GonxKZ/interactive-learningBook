"""Con esto se tomaron los chrome.txt del capítulo. Necesita Chrome y openssl, y no se ejecuta con los demás.

Abre un servidor de HTTP/1.1 con WebSocket en el 8081 y otro de HTTP/2 en el 8443, y manda a Chrome a
pagina.html. Deja en la carpeta que se le diga los bytes que llegan, tal cual, y el registro de Chrome,
donde están los paquetes de SCTP antes de cifrarse.
"""

import base64
import hashlib
import socket
import ssl
import subprocess
import sys
import threading
import time
from pathlib import Path

from hpack import Tabla
from tramas import DATA, FIN, FIN_DE_CABECERAS, HEADERS, PING, PREFACIO, SETTINGS, bloque, poner, sacar

AQUI = Path(sys.argv[1]).resolve()
PAGINA = Path(__file__).with_name("pagina.html").read_bytes()
GALLETA = "sesion=5f2b7c1e9a4d4e0c8b6a3f1d2e7c9b0a"
EMPIEZA = time.monotonic()
APUNTES: list[str] = []
TERMINA = {"http": threading.Event(), "https": threading.Event()}


def apuntar(*que):
    APUNTES.append(" ".join(map(str, (round((time.monotonic() - EMPIEZA) * 1000), *que))))


def cuerpo_de(ruta):
    if ruta == "/":
        return PAGINA, "text/html"
    if ruta.startswith("/pieza/"):
        return b"p" * 100, "text/plain"
    return b"ok", "text/plain"


def http1(conexion, numero):
    datos = b""
    while True:
        while b"\r\n\r\n" not in datos:
            if not (trozo := conexion.recv(65536)):
                return
            datos += trozo
        cabeza, _, datos = datos.partition(b"\r\n\r\n")
        primera, *renglones = cabeza.decode().split("\r\n")
        ruta = primera.split(" ")[1]
        cabeceras = {n.lower(): v for n, v in (renglon.split(": ", 1) for renglon in renglones)}
        while len(datos) < int(cabeceras.get("content-length", 0)):
            datos += conexion.recv(65536)
        datos = datos[int(cabeceras.get("content-length", 0)) :]
        apuntar("http1", numero, ruta)
        (AQUI / f"peticion{ruta.partition('?')[0].replace('/', '-')}.txt").write_bytes(cabeza + b"\r\n\r\n")
        if ruta == "/ws":
            return websocket(conexion, cabeceras["sec-websocket-key"], datos)
        if ruta.startswith("/pieza/"):
            time.sleep(0.2)
        cuerpo, tipo = cuerpo_de(ruta)
        galleta = f"Set-Cookie: {GALLETA}\r\n" if ruta == "/" else ""
        conexion.sendall(
            f"HTTP/1.1 200 OK\r\nContent-Type: {tipo}\r\nContent-Length: {len(cuerpo)}\r\n{galleta}\r\n".encode()
            + cuerpo
        )
        if ruta == "/fin":
            TERMINA["http"].set()


def websocket(conexion, clave, todo):
    fija = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
    acepta = base64.b64encode(hashlib.sha1((clave + fija).encode()).digest()).decode()
    conexion.sendall(
        "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
        f"Sec-WebSocket-Accept: {acepta}\r\n\r\n".encode()
    )
    # Cuatro mensajes: 6 + 4, 6 + 20, 8 + 200 y 14 + 70 000 bytes. La página espera cuatro respuestas.
    while len(todo) < 10 + 26 + 208 + 70014:
        todo += conexion.recv(65536)
    conexion.sendall(b"\x81\x00" * 4)
    while trozo := conexion.recv(65536):
        todo += trozo
        conexion.sendall(b"\x88\x02\x03\xe8")
    (AQUI / "websocket.bin").write_bytes(todo)


def http2(conexion, numero):
    conexion = CONTEXTO.wrap_socket(conexion, server_side=True)
    todo = datos = b""
    suyas, mias = Tabla(), Tabla()
    conexion.sendall(poner(SETTINGS, 0, 0))
    while trozo := conexion.recv(65536):
        todo, datos = todo + trozo, datos + trozo
        (AQUI / f"http2-{numero}.bin").write_bytes(todo)
        if len(todo) < len(PREFACIO):
            continue
        tramas, datos = sacar(datos.removeprefix(PREFACIO))
        for tipo, banderas, flujo, carga in tramas:
            if tipo in (SETTINGS, PING) and not banderas & 1:
                conexion.sendall(poner(tipo, 1, 0, carga if tipo == PING else b""))
            if tipo == HEADERS:
                ruta = dict(cabecera for cabecera, _ in suyas.leer(bloque(banderas, carga)))[":path"]
                cuerpo, clase = cuerpo_de(ruta)
                respuesta = [(":status", "200"), ("content-type", clase), ("content-length", str(len(cuerpo)))]
                respuesta += [("set-cookie", GALLETA)] if ruta == "/" else []
                conexion.sendall(poner(HEADERS, FIN_DE_CABECERAS, flujo, b"".join(mias.escribir(respuesta))))
                conexion.sendall(poner(DATA, FIN, flujo, cuerpo))
                if ruta == "/fin":
                    TERMINA["https"].set()


def oir(puerto, atender):
    with socket.create_server(("127.0.0.1", puerto)) as oido:
        numero = 0
        while True:
            conexion, _ = oido.accept()
            numero += 1
            threading.Thread(target=atender, args=(conexion, numero), daemon=True).start()


subprocess.run(
    f"openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 2 -subj /CN=localhost "
    f"-keyout {AQUI}/clave.pem -out {AQUI}/certificado.pem",
    shell=True, check=True, stderr=subprocess.DEVNULL,
)
CONTEXTO = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
CONTEXTO.load_cert_chain(AQUI / "certificado.pem", AQUI / "clave.pem")
CONTEXTO.set_alpn_protocols(["h2"])
for puerto, atender in ((8081, http1), (8443, http2)):
    threading.Thread(target=oir, args=(puerto, atender), daemon=True).start()

for esquema, puerto in (("http", 8081), ("https", 8443)):
    with (AQUI / f"chrome-{esquema}.log").open("wb") as registro:
        chrome = subprocess.Popen(
            [
                "google-chrome", "--headless=new", "--no-first-run", "--ignore-certificate-errors", "--lang=es",
                f"--user-data-dir={AQUI}/perfil", "--enable-logging=stderr", "--v=1", "--vmodule=*text_pcap*=3",
                f"{esquema}://localhost:{puerto}/",
            ],
            stdout=registro,
            stderr=registro,
        )
        print(esquema, "entero" if TERMINA[esquema].wait(40) else "se ha quedado a medias")
        chrome.terminate()
        chrome.wait()
(AQUI / "apuntes.txt").write_text("\n".join(APUNTES) + "\n")
