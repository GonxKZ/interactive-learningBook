import socket
import subprocess
import threading

puerta = socket.create_server(("127.0.0.1", 7777))
cliente = socket.create_connection(("127.0.0.1", 7777))
servidor, _ = puerta.accept()
threading.Thread(target=servidor.sendall, args=(bytes(1 << 20),)).start()
while len(cliente.recv(1 << 16, socket.MSG_PEEK)) == 0:
    pass
faltan = 1 << 20
while faltan:
    faltan -= len(cliente.recv(faltan))
subprocess.run(["ss", "--tcp", "--info", "--no-header", "sport", "=", ":7777"])
