"""Se pone delante de varios servidores. No sabe que son de un cine."""

import http.client
import re
import sys
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from itertools import cycle

puerto, *detras = map(int, sys.argv[1:])
turno = cycle(detras)
guardado = {}  # dirección → (hasta cuándo vale, respuesta)


class Intermediario(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    # region: atiende
    def do_GET(self):
        hasta, respuesta = guardado.get(self.path, (0, None))
        if time.monotonic() > hasta:
            respuesta = self.pregunta(next(turno))
            vale = re.search(r"max-age=(\d+)", respuesta[0]["Cache-Control"])
            if vale:
                hasta = time.monotonic() + int(vale[1])
                guardado[self.path] = hasta, respuesta
        self.manda(*respuesta)

    def pregunta(self, puerto):
        """La misma petición, a uno de los de detrás."""
        otro = http.client.HTTPConnection("127.0.0.1", puerto)
        otro.request("GET", self.path, headers=dict(self.headers))
        respuesta = otro.getresponse()
        return dict(respuesta.getheaders()), respuesta.read()
    # endregion

    def manda(self, cabeceras, cuerpo):
        self.send_response_only(200)
        for nombre, valor in cabeceras.items():
            self.send_header(nombre, valor)
        self.end_headers()
        self.wfile.write(cuerpo)

    def log_message(self, *_):
        pass


ThreadingHTTPServer(("127.0.0.1", puerto), Intermediario).serve_forever()
