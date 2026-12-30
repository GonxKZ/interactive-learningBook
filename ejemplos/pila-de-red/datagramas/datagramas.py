import socket
import sys


def pareja():
    recibe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    recibe.bind(("127.0.0.1", 0))
    recibe.settimeout(0.2)
    envia = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    envia.connect(recibe.getsockname())
    return envia, recibe


def fronteras():
    envia, recibe = pareja()
    envia.send(b"uno")
    envia.send(b"dos")
    print("primer recv:", recibe.recv(100))
    print("segundo recv:", recibe.recv(100))


def nadie():
    envia, recibe = pareja()
    recibe.close()
    print("enviados", envia.send(b"hola"), "bytes a un puerto en el que no hay nadie")


def de_golpe():
    envia, recibe = pareja()
    for i in range(1000):
        envia.send(i.to_bytes(2) + bytes(998))
    llegan = []
    try:
        while True:
            llegan.append(int.from_bytes(recibe.recv(1000)[:2]))
    except TimeoutError:
        print(f"enviados 1000, leídos {len(llegan)}, el último es el {llegan[-1]}")


{"fronteras": fronteras, "nadie": nadie, "golpe": de_golpe}[sys.argv[1]]()
