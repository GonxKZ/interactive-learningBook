import threading

class Contador:
    def __init__(self):
        self.valor = 0
        self.turno = threading.Lock()

def uno():
    return 1

# region: sumar
def sumar(contador, veces):
    for i in range(veces):
        paso = uno()
        with contador.turno:
            contador.valor = contador.valor + paso
# endregion

contador = Contador()
grupo = [threading.Thread(target=sumar, args=(contador, 100_000))
         for i in range(4)]
for hilo in grupo:
    hilo.start()
for hilo in grupo:
    hilo.join()
print("faltan", 400_000 - contador.valor)
