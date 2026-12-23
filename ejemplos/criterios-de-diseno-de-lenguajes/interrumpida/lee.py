import os
import signal
import time

signal.signal(signal.SIGALRM, lambda senal, marco: print("ha llegado la señal"))
lee, escribe = os.pipe()
if os.fork() == 0:  # otro proceso, que tarda dos segundos en escribir
    time.sleep(2)
    os.write(escribe, b"hola")
    os._exit(0)

signal.alarm(1)
print("read ha leído", os.read(lee, 4))
