"""Lo que cuesta mandar un mensaje corto desde el navegador, según por dónde vaya."""

from pathlib import Path

from hpack import Tabla
from tramas import DATA, FIN, FIN_DE_CABECERAS, HEADERS, poner

TAMAÑOS = (20, 200, 1000)


def cabeceras_de_chrome(largo):
    """Las de la petición de Chrome, y las tres que añade cuando hay cuerpo."""
    primera, *demas = Path("chrome-http1.txt").read_text().splitlines()[:-1]
    return [
        primera.replace("GET /pieza/1", "POST /estado"),
        *demas,
        f"Content-Length: {largo}",
        "Content-Type: text/plain;charset=UTF-8",
        "Origin: http://localhost:8081",
    ]


def http1(largo):
    pide = sum(len(renglon) + 2 for renglon in cabeceras_de_chrome(largo)) + 2
    return pide, len("HTTP/1.1 204 No Content\r\n\r\n")


def http2(largo):
    """La segunda vez que se manda, cuando la tabla ya tiene las cabeceras."""
    primera, maquina, _, *demas = cabeceras_de_chrome(largo)
    lista = [(":method", "POST"), (":path", "/estado"), (":scheme", "https"), (":authority", maquina[6:])]
    lista += [(nombre.lower(), valor) for nombre, valor in (renglon.split(": ", 1) for renglon in demas)]
    suya, mia = Tabla(), Tabla()
    suya.escribir(lista)
    pide = poner(HEADERS, FIN_DE_CABECERAS, 3, b"".join(suya.escribir(lista))) + poner(DATA, FIN, 3)
    contesta = poner(HEADERS, FIN | FIN_DE_CABECERAS, 3, b"".join(mia.escribir([(":status", "204")])))
    return len(pide), len(contesta)


def websocket(largo):
    return 2 + (0 if largo < 126 else 2) + 4, 0


def canal(largo):
    return 12 + 16 + -largo % 4, 0


# region debajo
TCP_CON_TLS = 20 + 32 + 22  # IP, TCP con sus marcas de tiempo y el sobre de TLS 1.3
UDP_CON_DTLS = 20 + 8 + 37  # IP, UDP y el sobre de DTLS 1.2 con AES-GCM
# endregion debajo

print("                 lo que añade a la ida, a la vuelta, y todo junto en el cable")
for largo in TAMAÑOS:
    print(f"mensaje de {largo} bytes")
    for nombre, como, debajo in (
        ("HTTP/1.1", http1, TCP_CON_TLS),
        ("HTTP/2", http2, TCP_CON_TLS),
        ("WebSocket", websocket, TCP_CON_TLS),
        ("canal de datos", canal, UDP_CON_DTLS),
    ):
        ida, vuelta = como(largo)
        cable = ida + largo + debajo + (vuelta + debajo if vuelta else 0)
        print(f"  {nombre:14} {ida:4}  {vuelta:3}   {cable:5} bytes, {100 * largo / cable:3.0f} % es mensaje")
