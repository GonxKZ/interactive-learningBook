"""Las tramas de WebSocket, según el RFC 6455."""

import base64
import hashlib

CONTINUACION, TEXTO, BINARIO, CIERRE, PING, PONG = 0, 1, 2, 8, 9, 10
NOMBRES = {0: "continuación", 1: "texto", 2: "binario", 8: "cierre", 9: "ping", 10: "pong"}


# region saludo
def respuesta_a(clave):
    """Lo que tiene que contestar el servidor a un Sec-WebSocket-Key."""
    fija = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
    return base64.b64encode(hashlib.sha1((clave + fija).encode()).digest()).decode()
# endregion saludo


def tapar(carga, mascara):
    """XOR con los cuatro octetos, dando vueltas. Destapar es lo mismo."""
    return bytes(octeto ^ mascara[i % 4] for i, octeto in enumerate(carga))


# region poner
def poner(tipo, carga, mascara=b"", ultima=True):
    primero = tipo | (0x80 if ultima else 0)
    con_mascara = 0x80 if mascara else 0
    if len(carga) < 126:
        largo = bytes([con_mascara | len(carga)])
    elif len(carga) < 65536:
        largo = bytes([con_mascara | 126]) + len(carga).to_bytes(2)
    else:
        largo = bytes([con_mascara | 127]) + len(carga).to_bytes(8)
    cuerpo = tapar(carga, mascara) if mascara else carga
    return bytes([primero]) + largo + mascara + cuerpo
# endregion poner


# region sacar
def sacar(leer):
    """Una trama. `leer(n)` da los n octetos siguientes de la conexión."""
    primero, segundo = leer(2)
    largo = segundo & 0x7F
    if largo == 126:
        largo = int.from_bytes(leer(2))
    elif largo == 127:
        largo = int.from_bytes(leer(8))
    mascara = leer(4) if segundo & 0x80 else b""
    carga = leer(largo)
    if mascara:
        carga = tapar(carga, mascara)
    return primero & 0x0F, bool(primero & 0x80), mascara, carga
# endregion sacar
