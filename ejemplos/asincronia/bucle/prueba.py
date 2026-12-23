"""Ana se conecta y se queda callada. Después llega Luis."""
import importlib, socket, sys, threading

servidor = socket.create_server(("127.0.0.1", 0))
puerto = servidor.getsockname()
sirve = importlib.import_module(sys.argv[1]).sirve
threading.Thread(target=sirve, args=(servidor,), daemon=True).start()

# region: manda
def manda(enchufe, texto):
    enchufe.sendall(texto)
    try:
        return enchufe.recv(100).decode()
    except TimeoutError:
        return "nadie contesta"
# endregion

# region: clientes
ana = socket.create_connection(puerto, timeout=1)
luis = socket.create_connection(puerto, timeout=1)
print("Luis:", manda(luis, b"Luis"))
print("Ana: ", manda(ana, b"Ana"))
print("Ana: ", manda(ana, b"ya estoy"))
# endregion

if sys.argv[1] != "uno":
    # region: callados
    callados = [socket.create_connection(puerto) for _ in range(200)]
    eva = socket.create_connection(puerto, timeout=1)
    print("Eva: ", manda(eva, b"Eva"))
    print("con 203 conexiones, hilos del servidor:", threading.active_count() - 1)
    # endregion
