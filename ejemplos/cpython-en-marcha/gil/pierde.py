import threading

class Contador:
    valor = 0

def uno():
    return 1

# region: sumar
def seguido(contador, veces):
    for i in range(veces):
        contador.valor += 1

def con_llamada(contador, veces):
    for i in range(veces):
        contador.valor = contador.valor + uno()
# endregion

def faltan(funcion, hilos=4, veces=300_000):
    contador = Contador()
    grupo = [threading.Thread(target=funcion, args=(contador, veces))
             for i in range(hilos)]
    for hilo in grupo:
        hilo.start()
    for hilo in grupo:
        hilo.join()
    return hilos * veces - contador.valor

print("seguido, faltan:    ", faltan(seguido))
print("con llamada, faltan:", faltan(con_llamada))
