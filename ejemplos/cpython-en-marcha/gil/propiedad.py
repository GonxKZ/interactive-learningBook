import threading

class Contador:
    guardado = 0

    @property
    def valor(self):
        return self.guardado

    @valor.setter
    def valor(self, nuevo):
        self.guardado = nuevo

def seguido(contador, veces):
    for i in range(veces):
        contador.valor += 1

contador = Contador()
grupo = [threading.Thread(target=seguido, args=(contador, 300_000))
         for i in range(4)]
for hilo in grupo:
    hilo.start()
for hilo in grupo:
    hilo.join()
print("con una propiedad, faltan:", 1_200_000 - contador.valor)
