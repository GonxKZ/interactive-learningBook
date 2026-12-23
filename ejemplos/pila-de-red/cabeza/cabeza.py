import sys

IDA, CADA, PERDIDO = 28, 20, 3


def llegadas():
    """Una voz manda un paquete cada 20 ms. El 3 se pierde y hay que repetirlo."""
    for n in range(1, 11):
        if n != PERDIDO:
            yield n * CADA + IDA, n
    # Quien envía se entera por las confirmaciones de los tres siguientes.
    aviso = (PERDIDO + 3) * CADA + IDA
    yield aviso + IDA + IDA, PERDIDO


def en_orden(paquetes):
    esperado, guardados = 1, {}
    for cuando, n in paquetes:
        guardados[n] = cuando
        while esperado in guardados:
            yield cuando, esperado
            esperado += 1


paquetes = sorted(llegadas())
entrega = {n: t for t, n in (en_orden(paquetes) if sys.argv[1] == "tcp" else paquetes)}
for n in range(1, 11):
    sale = n * CADA
    if sys.argv[1] == "udp" and n == PERDIDO:
        print(f"{n:2}  sale a los {sale:3} ms y no llega")
    else:
        print(f"{n:2}  sale a los {sale:3} ms y el programa lo lee {entrega[n] - sale:3} ms después")
