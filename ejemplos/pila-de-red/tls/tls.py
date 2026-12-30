import ssl

NOMBRES = {20: "cambio", 21: "alerta", 22: "apretón", 23: "cifrado"}


class Lado:
    """Un extremo de TLS sin red. Lo que quiere mandar se queda en `salida`."""

    def __init__(self, contexto, servidor=False, sesion=None):
        self.entrada, self.salida = ssl.MemoryBIO(), ssl.MemoryBIO()
        self.tls = contexto.wrap_bio(
            self.entrada, self.salida, server_side=servidor, session=sesion
        )
        self.listo = False

    def avanzar(self):
        try:
            self.tls.do_handshake()
            self.listo = True
        except ssl.SSLWantReadError:
            pass
        return self.salida.read()

    def leer(self):
        try:
            return self.tls.read(1 << 20)
        except ssl.SSLWantReadError:
            return b""


def contextos(version):
    cliente = ssl.create_default_context(cafile="certificado.pem")
    cliente.check_hostname = False
    servidor = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    servidor.load_cert_chain("certificado.pem", "clave.pem")
    cliente.maximum_version = cliente.minimum_version = version
    return cliente, servidor


def registros(trozo):
    """Parte los bytes por donde lo dicen las cabeceras de 5 bytes."""
    while trozo:
        mide = 5 + int.from_bytes(trozo[3:5])
        yield trozo[:mide]
        trozo = trozo[mide:]
