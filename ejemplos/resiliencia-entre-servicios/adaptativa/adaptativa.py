"""Un cliente que se calla él solo cuando le dicen mucho que no."""

import random
from collections import deque

PUEDE = 100              # peticiones que acepta el servidor por segundo
VENTANA = 120            # segundos que recuerda el cliente


# region: cliente
class Cliente:
    def __init__(self, k):
        self.k = k
        self.azar = random.Random(21)
        self.quiso = self.aceptadas = 0          # en los dos minutos
        self.segundos = deque([(0, 0)] * VENTANA)

    def manda(self):
        """Tira la moneda antes de gastar red."""
        de_mas = self.quiso - self.k * self.aceptadas
        return self.azar.random() >= de_mas / (self.quiso + 1)

    def acaba_un_segundo(self, quiso, aceptadas):
        viejo_quiso, viejo_aceptadas = self.segundos.popleft()
        self.segundos.append((quiso, aceptadas))
        self.quiso += quiso - viejo_quiso
        self.aceptadas += aceptadas - viejo_aceptadas
# endregion


def simular(k, quiere, segundos=600):
    """Peticiones por segundo que le llegan al servidor, tras el rodaje."""
    cliente, llegan = Cliente(k), 0
    for segundo in range(segundos):
        manda = sum(cliente.manda() for _ in range(quiere))
        cliente.acaba_un_segundo(quiere, min(manda, PUEDE))
        if segundo >= segundos // 2:
            llegan += manda
    return llegan / (segundos // 2)


print("el servidor puede con 100 por segundo")
print("quieren mandar   llegan con K = 2   llegan con K = 1,1")
for quiere in 80, 150, 400, 1000:
    print(f"{quiere:14}{simular(2, quiere):19.0f}{simular(1.1, quiere):21.0f}")
