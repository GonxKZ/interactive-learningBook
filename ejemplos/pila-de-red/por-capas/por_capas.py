import socket
import struct

SO_TIMESTAMPING = 37
AL_SALIR, POR_PROGRAMA = 1 << 1, 1 << 4


def con_copia(s):
    """Pide a Linux una copia de cada paquete que salga de este socket."""
    s.setsockopt(socket.SOL_SOCKET, SO_TIMESTAMPING, AL_SALIR | POR_PROGRAMA)


def copia(s):
    datos, *_ = s.recvmsg(4096, 512, socket.MSG_ERRQUEUE)
    return datos[14:]  # los 14 primeros son de la red local


def guardar(paquete, nombre):
    with open(nombre, "wb") as f:
        f.write(struct.pack("=IHHiIII", 0xA1B2C3D4, 2, 4, 0, 0, 65535, 101))
        f.write(struct.pack("=IIII", 0, 0, len(paquete), len(paquete)) + paquete)


def por_udp():
    recibe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    recibe.bind(("127.0.0.1", 7777))
    envia = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    con_copia(envia)
    envia.sendto(b"hola\n", ("127.0.0.1", 7777))
    return copia(envia)


def por_tcp():
    puerta = socket.create_server(("127.0.0.1", 7778))
    envia = socket.create_connection(("127.0.0.1", 7778))
    con_copia(envia)
    envia.send(b"hola\n")
    return copia(envia)


if __name__ == "__main__":
    for nombre, paquete in ("UDP", por_udp()), ("TCP", por_tcp()):
        print(f"{nombre}: {len(paquete)} bytes")
        print(paquete.hex(" "))
        guardar(paquete, nombre + ".pcap")
