import ssl
import sys

from tls import Lado, contextos, registros


def pareja():
    de_cliente, de_servidor = contextos(ssl.TLSVersion.TLSv1_3)
    a, b = Lado(de_cliente), Lado(de_servidor, servidor=True)
    while not (a.listo and b.listo):
        b.entrada.write(a.avanzar())
        a.entrada.write(b.avanzar())
    a.leer()
    return a, b


def cifrar(lado, datos):
    lado.tls.write(datos)
    return lado.salida.read()


def bytes_de_uno():
    a, _ = pareja()
    r = cifrar(a, b"hola\n")
    print(f"«hola» y el salto son 5 bytes. El registro mide {len(r)}:")
    print(r.hex(" "))


def tamaños():
    a, _ = pareja()
    for n in 1, 100, 1400, 16384, 16385, 100_000:
        r = list(registros(cifrar(a, bytes(n))))
        print(f"{n:6} bytes: {len(r)} registros, {sum(map(len, r)) - n} de más")


def falta_uno():
    a, b = pareja()
    r = cifrar(a, bytes(16384))
    b.entrada.write(r[:-1])
    print(f"llegan {len(r) - 1} bytes de {len(r)}, y el programa lee {len(b.leer())}")
    b.entrada.write(r[-1:])
    print(f"llega el que faltaba, y el programa lee {len(b.leer())}")


def un_bit():
    a, b = pareja()
    r = bytearray(cifrar(a, b"paga 10 euros"))
    r[12] ^= 1
    b.entrada.write(r)
    try:
        print(b.leer())
    except ssl.SSLError as e:
        print("un bit cambiado por el camino:", e.reason)


{"bytes": bytes_de_uno, "de-mas": tamaños, "falta": falta_uno, "bit": un_bit}[sys.argv[1]]()
