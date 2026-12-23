"""JSON, con la biblioteca de Python, para comparar."""

import json

from particula import Particula


def nube(particulas):
    return json.dumps([p._asdict() for p in particulas],
                      separators=(",", ":")).encode()


def x_de(vista, cuales):
    """La biblioteca lee el texto entero, letra a letra."""
    vista.lineas |= set(range(len(vista.bytes) // 64 + 1))
    vista.lecturas += len(vista.bytes)
    todas = json.loads(vista.bytes)
    for i in cuales:
        yield todas[i]["x"]
