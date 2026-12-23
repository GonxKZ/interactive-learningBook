"""Lo que cuesta mandar un mensaje corto desde el navegador, según por dónde vaya."""

from pathlib import Path

from hpack import Tabla, poner_numero, poner_texto
from tramas import DATA, FIN, FIN_DE_CABECERAS, HEADERS, PRIORIDAD, poner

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


def bloque_de_chrome(tabla, cabeceras):
    """Cinco bytes de prioridad, y la ruta sin apuntarla en la tabla."""
    trozos = [bytes(5)]
    for nombre, valor in cabeceras:
        if nombre == ":path":
            trozos.append(poner_numero(4, 4, 0) + poner_texto(valor))
        else:
            trozos += tabla.escribir([(nombre, valor)])
    return b"".join(trozos)


def http2(largo):
    """La segunda vez que se manda, cuando la tabla ya tiene las cabeceras."""
    primera, maquina, _, *demas = cabeceras_de_chrome(largo)
    lista = [(":method", "POST"), (":path", "/estado"), (":scheme", "https"), (":authority", maquina[6:])]
    lista += [(nombre.lower(), valor) for nombre, valor in (renglon.split(": ", 1) for renglon in demas)]
    suya, mia = Tabla(), Tabla()
    bloque_de_chrome(suya, lista)
    pide = poner(HEADERS, FIN_DE_CABECERAS | PRIORIDAD, 3, bloque_de_chrome(suya, lista)) + poner(DATA, FIN, 3)
    contesta = poner(HEADERS, FIN | FIN_DE_CABECERAS, 3, b"".join(mia.escribir([(":status", "204")])))
    return len(pide), len(contesta)


def websocket(largo):
    return 2 + (0 if largo < 126 else 2) + 4, 0


def canal(largo):
    return 12 + 16 + -largo % 4, 0


# region: debajo
TCP_CON_TLS = 20 + 32 + 22  # IP, TCP con sus marcas de tiempo y el sobre de TLS 1.3
UDP_CON_DTLS = 20 + 8 + 22  # IP, UDP y el sobre de DTLS 1.3
# endregion

print("del navegador al servidor: lo que se añade a la ida, a la vuelta, y todo junto en el cable")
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

# Un evento del servidor es «data:», el mensaje y dos saltos de línea. HTTP/1.1 lo manda como un
# trozo, con su tamaño en hexadecimal delante, y HTTP/2, en una trama DATA.
evento = "data:" + "m" * TAMAÑOS[0] + "\n\n"
en_http1 = f"{len(evento):x}\r\n{evento}\r\n"
print(f"del servidor al navegador, lo que se añade a {TAMAÑOS[0]} bytes")
print(f"  WebSocket {2:19}")
print(f"  evento, por HTTP/1.1 {len(en_http1) - TAMAÑOS[0]:8}")
print(f"  evento, por HTTP/2 {len(poner(DATA, 0, 1, evento.encode())) - TAMAÑOS[0]:10}")
print(f"  canal de datos {canal(TAMAÑOS[0])[0]:14}")
