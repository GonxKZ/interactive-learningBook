"""Un bucle de eventos entero: una cola, un vigía y corutinas que esperan futuros."""
import select
from collections import deque

# region: futuro
class Futuro:
    """Un valor que todavía no ha llegado."""

    def __init__(self):
        self.ha_llegado, self.valor, self.despues = False, None, []

    def llega(self, valor):
        self.ha_llegado, self.valor = True, valor
        listas.extend(self.despues)

    def __await__(self):
        if not self.ha_llegado:
            yield self
        return self.valor
# endregion

listas = deque()          # funciones que ya se pueden llamar
vigia = select.epoll()    # pregunta al sistema qué conexiones tienen algo
esperan = {}              # número de conexión → futuro que la espera

def se_puede_leer(conexion):
    futuro = esperan[conexion.fileno()] = Futuro()
    vigia.register(conexion, select.EPOLLIN)
    return futuro

def lanza(corutina):
    listas.append(lambda: sigue(corutina))

def sigue(corutina):
    try:
        futuro = corutina.send(None)
    except StopIteration:
        return
    futuro.despues.append(lambda: sigue(corutina))

def gira():
    while True:
        while listas:
            listas.popleft()()
        for numero, _ in vigia.poll():
            vigia.unregister(numero)
            esperan.pop(numero).llega(None)
