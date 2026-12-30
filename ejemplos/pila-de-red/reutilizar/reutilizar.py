import socket
import threading

VECES, PREGUNTA, RESPUESTA = 20, bytes(100), bytes(1000)


def segmentos():
    """Los que ha mandado TCP en esta máquina, contando los dos lados."""
    with open("/proc/net/snmp") as f:
        nombres, valores = (l.split() for l in f if l.startswith("Tcp:"))
    return int(valores[nombres.index("OutSegs")])


def servir(puerta):
    while True:
        conexion, _ = puerta.accept()
        with conexion:
            while conexion.recv(1000):
                conexion.sendall(RESPUESTA)


def preguntar(s):
    s.sendall(PREGUNTA)
    s.recv(2000)


puerta = socket.create_server(("127.0.0.1", 0))
threading.Thread(target=servir, args=(puerta,), daemon=True).start()
direccion = puerta.getsockname()

antes = segmentos()
for _ in range(VECES):
    with socket.create_connection(direccion) as s:
        preguntar(s)
print("una conexión por petición:", segmentos() - antes, "segmentos")

antes = segmentos()
with socket.create_connection(direccion) as s:
    for _ in range(VECES):
        preguntar(s)
print("una conexión para todas:  ", segmentos() - antes, "segmentos")
