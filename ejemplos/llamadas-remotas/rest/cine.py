"""Un cine por HTTP, con la compra a medias guardada en el servidor o no."""

import json
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

PRECIO = 7
elegidas = {}  # sesión → butacas. Vive en la memoria de este proceso


class Cine(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    nombre = sys.argv[2]

    def do_GET(self):
        camino = urlparse(self.path)
        datos = {n: v[0] for n, v in parse_qs(camino.query).items()}
        getattr(self, camino.path.strip("/"))(datos)

    # region: con
    def elige(self, datos):
        """La butaca se apunta aquí, en la sesión de quien la pide."""
        suyas = elegidas.setdefault(self.headers["Cookie"], [])
        suyas.append(datos["butaca"])
        self.manda({"elegidas": suyas})

    def total(self, _):
        suyas = elegidas.get(self.headers["Cookie"], [])
        self.manda({"elegidas": suyas, "euros": PRECIO * len(suyas)})
    # endregion

    # region: sin
    def cuenta(self, datos):
        """Todo lo que hace falta viene en la petición."""
        suyas = datos["butacas"].split(",")
        self.manda({"elegidas": suyas, "euros": PRECIO * len(suyas)})

    def cartel(self, _):
        self.manda({"hoy": "El tercer hombre"}, "public, max-age=60")
    # endregion

    def manda(self, que, guardar="no-store"):
        cuerpo = json.dumps(que, ensure_ascii=False).encode() + b"\n"
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.send_header("Cache-Control", guardar)
        self.send_header("X-Quien", self.nombre)
        self.end_headers()
        self.wfile.write(cuerpo)

    def log_message(self, *_):
        with open("visitas.txt", "a") as visitas:
            print(self.nombre, self.path, file=visitas)


ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), Cine).serve_forever()
