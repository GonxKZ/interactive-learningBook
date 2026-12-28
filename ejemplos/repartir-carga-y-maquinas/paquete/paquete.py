"""Los 24 bytes que pone Maglev delante, y cuántos paquetes caben."""

import struct
import sys

# region: cabecera
CON_GRE, CON_UDP = 47, 17


def resumen(cabecera):
    """La suma de comprobación de IP, de dos en dos bytes."""
    suma = sum(struct.unpack(f"!{len(cabecera) // 2}H", cabecera))
    while suma >> 16:
        suma = (suma & 0xFFFF) + (suma >> 16)
    return ~suma & 0xFFFF


def direccion(texto):
    return bytes(int(parte) for parte in texto.split("."))


def ip(desde, hacia, lleva, dentro):
    """Un paquete de IPv4 con cabecera de veinte bytes."""
    cabecera = struct.pack("!BBHHHBBH4s4s", 0x45, 0, 20 + len(dentro), 0,
                           0x4000, 64, lleva, 0,
                           direccion(desde), direccion(hacia))
    suma = struct.pack("!H", resumen(cabecera))
    return cabecera[:10] + suma + cabecera[12:] + dentro
# endregion


# region: envuelve
def envuelve(paquete, maglev, servidor):
    gre = struct.pack("!HH", 0, 0x0800)      # dentro va otro de IPv4
    return ip(maglev, servidor, CON_GRE, gre + paquete)


def abre(paquete):
    assert paquete[9] == CON_GRE and resumen(paquete[:20]) == 0
    return paquete[24:]
# endregion


def en_filas(trozo):
    return "\n".join("  " + trozo[n:n + 12].hex(" ")
                     for n in range(0, len(trozo), 12))


def bytes_de_mas():
    udp = struct.pack("!HHHH", 50_000, 443, 8 + 4, 0) + b"hola"
    usuario = ip("198.51.100.7", "203.0.113.1", CON_UDP, udp)
    fuera = envuelve(usuario, "10.0.0.9", "10.0.4.21")
    print(f"lo que manda el usuario: {len(usuario)} bytes, para 203.0.113.1")
    print(f"lo que sale de Maglev:   {len(fuera)} bytes, para 10.0.4.21")
    print("los que van delante:")
    print(en_filas(fuera[:24]))
    print("dentro sigue el mismo paquete:", abre(fuera) == usuario)


# region: caben
ENTRE_TRAMAS = 7 + 1 + 14 + 4 + 12     # preámbulo, Ethernet, CRC y pausa


def por_segundo(bytes_ip, gigabits=10):
    return gigabits * 1e9 / (8 * (bytes_ip + ENTRE_TRAMAS))
# endregion


def caben():
    print("en un enlace de 10 Gb/s")
    for tamaño in 1500, 100, 46:
        segundo = f"{por_segundo(tamaño):,.0f}".replace(",", " ")
        print(f"{tamaño:5} bytes{segundo:>12} por segundo,"
              f" uno cada {1e9 / por_segundo(tamaño):4.0f} ns")


{"bytes": bytes_de_mas, "caben": caben}[sys.argv[1]]()
