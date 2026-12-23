import threading, time

def esperar():
    time.sleep(0.3)

grupo = [threading.Thread(target=esperar) for i in range(10)]
inicio = time.perf_counter()
for hilo in grupo:
    hilo.start()
for hilo in grupo:
    hilo.join()
total = time.perf_counter() - inicio
print("diez esperas de 0,3 s, en menos de 1 s:", total < 1)
