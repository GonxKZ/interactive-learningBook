import threading, time

def trabajar(vueltas):
    total = 0
    for i in range(vueltas):
        total += i * i

def tardan(hilos):
    """Reparte el mismo trabajo y dice cuántos segundos lleva."""
    grupo = [threading.Thread(target=trabajar, args=(4_000_000 // hilos,))
             for i in range(hilos)]
    inicio = time.perf_counter()
    for hilo in grupo:
        hilo.start()
    for hilo in grupo:
        hilo.join()
    return time.perf_counter() - inicio

uno = min(tardan(1) for vez in range(5))
cuatro = min(tardan(4) for vez in range(5))
print("cuatro hilos, en la mitad de tiempo que uno:", cuatro < uno / 2)
