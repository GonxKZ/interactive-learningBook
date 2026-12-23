"""El mismo, con un hilo por conexión."""
from threading import Thread
from uno import atiende

# region: sirve
def sirve(servidor):
    while True:
        conexion, _ = servidor.accept()
        Thread(target=atiende, args=(conexion,), daemon=True).start()
# endregion
