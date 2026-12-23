from threading import Event, Thread

class UnaVez:
    def __init__(self):
        self.tiene_valor = Event()

    def da(self, valor):
        self.valor = valor
        self.tiene_valor.set()

    def lee(self):
        self.tiene_valor.wait()
        return self.valor

a, b = UnaVez(), UnaVez()
hilos = [
    Thread(target=lambda: a.da(b.lee() + 1), daemon=True),
    Thread(target=lambda: b.da(a.lee() - 1), daemon=True),
]
for hilo in hilos:
    hilo.start()
for hilo in hilos:
    hilo.join(timeout=1)
print("siguen esperando:", sum(hilo.is_alive() for hilo in hilos))
