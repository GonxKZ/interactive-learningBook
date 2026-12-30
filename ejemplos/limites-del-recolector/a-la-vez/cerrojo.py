import threading

# region: conexion
cerrojo = threading.Lock()
libres = []


class Conexion:
    def __init__(self, numero):
        self.numero = numero

    def __del__(self):
        if cerrojo.acquire(timeout=2):
            libres.append(self.numero)
            cerrojo.release()
        else:
            print(f"la {self.numero} ha esperado dos segundos y no ha podido")


abiertas = {7: Conexion(7), 8: Conexion(8)}


def cierra(numero):
    with cerrojo:
        del abiertas[numero]
# endregion


cierra(7)
print("números libres:", libres)
