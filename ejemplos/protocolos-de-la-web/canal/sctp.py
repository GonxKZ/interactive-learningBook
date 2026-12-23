"""Los paquetes de SCTP que Chrome mete en sus canales de datos, según el RFC 9260."""

TROZOS = {
    0: "DATA", 1: "INIT", 2: "INIT ACK", 3: "SACK", 10: "COOKIE ECHO", 11: "COOKIE ACK",
}
CLASES = {50: "orden", 51: "texto", 53: "binario"}


# region suma
def crc32c(datos):
    """La suma de comprobación de SCTP, bit a bit."""
    suma = 0xFFFFFFFF
    for octeto in datos:
        suma ^= octeto
        for _ in range(8):
            suma = suma >> 1 ^ (0x82F63B78 if suma & 1 else 0)
    return suma ^ 0xFFFFFFFF


def suma_bien(paquete):
    """La suma viaja en los bytes 8 a 11, y se calcula con ellos a cero."""
    return crc32c(paquete[:8] + bytes(4) + paquete[12:]) == int.from_bytes(paquete[8:12], "little")
# endregion suma


# region trozos
def trozos(paquete):
    i = 12
    while i < len(paquete):
        tipo, banderas = paquete[i], paquete[i + 1]
        largo = int.from_bytes(paquete[i + 2 : i + 4])
        yield tipo, banderas, paquete[i + 4 : i + largo]
        i += (largo + 3) // 4 * 4  # el siguiente empieza en múltiplo de cuatro


def datos(carga):
    """Los campos de un DATA: número, flujo, turno en el flujo, clase y contenido."""
    return (
        int.from_bytes(carga[:4]),
        int.from_bytes(carga[4:6]),
        int.from_bytes(carga[6:8]),
        int.from_bytes(carga[8:12]),
        carga[12:],
    )
# endregion trozos
