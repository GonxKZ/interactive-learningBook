"""Contesta a cada petición con lo que escriba un programa nuevo."""

import subprocess
import sys


# region lanzar
def lanzar(programa, metodo, ruta):
    _, _, consulta = ruta.partition("?")
    entorno = {"GATEWAY_INTERFACE": "CGI/1.1", "REQUEST_METHOD": metodo, "QUERY_STRING": consulta}
    hecho = subprocess.run([sys.executable, programa], env=entorno, capture_output=True, timeout=5)
    cabeceras, _, cuerpo = hecho.stdout.partition(b"\n\n")
    return cabeceras.decode(), cuerpo.decode()
# endregion lanzar


for ruta in ("/hora.py?quien=Ana", "/hora.py?quien=Bruno+y+Alba"):
    cabeceras, cuerpo = lanzar("hora.py", "GET", ruta)
    print(f"{ruta}\n  {cabeceras}\n  {cuerpo}", end="")
