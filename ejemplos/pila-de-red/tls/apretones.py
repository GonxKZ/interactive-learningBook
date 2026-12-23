import ssl
import sys

from tls import NOMBRES, Lado, contextos, registros


def enseñar(flecha, trozo):
    partes = ", ".join(f"{NOMBRES[r[0]]} de {len(r)}" for r in registros(trozo))
    print(f"  {flecha} {len(trozo):4} bytes ({partes})")


def conectar(cliente, servidor):
    vueltas = 0
    while True:
        ida = cliente.avanzar()
        if cliente.listo:
            break
        enseñar("→", ida)
        servidor.entrada.write(ida)
        vuelta = servidor.avanzar()
        enseñar("←", vuelta)
        cliente.entrada.write(vuelta)
        vueltas += 1
    cliente.tls.write(b"GET /")
    enseñar("→", ida + cliente.salida.read())
    print(f"  esperas antes de mandar la petición: {vueltas}")
    return ida


version = {"1.2": ssl.TLSVersion.TLSv1_2, "1.3": ssl.TLSVersion.TLSv1_3}[sys.argv[1]]
de_cliente, de_servidor = contextos(version)

print(f"TLS {sys.argv[1]}, la primera vez")
cliente, servidor = Lado(de_cliente), Lado(de_servidor, servidor=True)
servidor.entrada.write(conectar(cliente, servidor))
cliente.entrada.write(servidor.avanzar())  # con esto llega la sesión para otra vez
cliente.leer()

print(f"TLS {sys.argv[1]}, volviendo con la sesión guardada")
otro = Lado(de_cliente, sesion=cliente.tls.session)
conectar(otro, Lado(de_servidor, servidor=True))
print("  sesión reutilizada:", "sí" if otro.tls.session_reused else "no")
