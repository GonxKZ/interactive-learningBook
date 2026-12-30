import threading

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


# region: fuera
def cierra(numero):
    with cerrojo:
        conexion = abiertas.pop(numero)
    del conexion  # se va aquí, con el cerrojo ya suelto
# endregion


cierra(7)
print("números libres:", libres)
