"""Las tramas de HTTP/2, según el RFC 9113."""

# region tipos
PREFACIO = b"PRI * HTTP/2.0\r\n\r\nSM\r\n\r\n"

TIPOS = [
    "DATA", "HEADERS", "PRIORITY", "RST_STREAM", "SETTINGS",
    "PUSH_PROMISE", "PING", "GOAWAY", "WINDOW_UPDATE", "CONTINUATION",
]
DATA, HEADERS, PRIORITY, RST_STREAM, SETTINGS, _, PING, GOAWAY, WINDOW_UPDATE, _ = range(10)

FIN, ACUSE = 0x01, 0x01  # el mismo bit, según el tipo
FIN_DE_CABECERAS, RELLENO, PRIORIDAD = 0x04, 0x08, 0x20
# endregion tipos


# region trama
def poner(tipo, banderas, flujo, carga=b""):
    return (
        len(carga).to_bytes(3)
        + bytes([tipo, banderas])
        + flujo.to_bytes(4)
        + carga
    )


def sacar(datos):
    """Saca de `datos` las tramas enteras y devuelve también lo que sobra."""
    tramas, i = [], 0
    while len(datos) - i >= 9:
        largo = int.from_bytes(datos[i : i + 3])
        if len(datos) - i < 9 + largo:
            break
        tipo, banderas = datos[i + 3], datos[i + 4]
        flujo = int.from_bytes(datos[i + 5 : i + 9]) & 0x7FFFFFFF
        tramas.append((tipo, banderas, flujo, datos[i + 9 : i + 9 + largo]))
        i += 9 + largo
    return tramas, datos[i:]
# endregion trama


def nombre(tipo):
    return TIPOS[tipo] if tipo < len(TIPOS) else f"tipo {tipo}"


def marcas(tipo, banderas):
    if tipo in (SETTINGS, PING):
        return "ACK" if banderas & ACUSE else ""
    puestas = []
    if tipo in (DATA, HEADERS) and banderas & FIN:
        puestas.append("END_STREAM")
    if tipo == HEADERS and banderas & FIN_DE_CABECERAS:
        puestas.append("END_HEADERS")
    if tipo == HEADERS and banderas & PRIORIDAD:
        puestas.append("PRIORITY")
    return " ".join(puestas)


def bloque(banderas, carga):
    """Las cabeceras de una trama HEADERS, sin relleno ni prioridad."""
    if banderas & RELLENO:
        carga = carga[1 : len(carga) - carga[0]]
    return carga[5:] if banderas & PRIORIDAD else carga


AJUSTES = {
    1: "HEADER_TABLE_SIZE",
    2: "ENABLE_PUSH",
    3: "MAX_CONCURRENT_STREAMS",
    4: "INITIAL_WINDOW_SIZE",
    5: "MAX_FRAME_SIZE",
    6: "MAX_HEADER_LIST_SIZE",
}


def ajustes(carga):
    pares = [(carga[i : i + 2], carga[i + 2 : i + 6]) for i in range(0, len(carga), 6)]
    numeros = [(int.from_bytes(que), int.from_bytes(cuanto)) for que, cuanto in pares]
    return [(AJUSTES.get(que, f"ajuste {que}"), cuanto) for que, cuanto in numeros]
