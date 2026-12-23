import threading, time

saldo = 100
turno = threading.Lock()

# region: sacar
def sacar(cantidad):
    global saldo
    with turno:
        if saldo >= cantidad:
            time.sleep(0.01)
            saldo = saldo - cantidad
# endregion

grupo = [threading.Thread(target=sacar, args=(100,)) for i in range(2)]
for hilo in grupo:
    hilo.start()
for hilo in grupo:
    hilo.join()
print("quedan", saldo)
