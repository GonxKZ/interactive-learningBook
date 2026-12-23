"""La foto sin orden en los canales, si solo avisa el marcador."""

import desorden
from banco import MARCADOR
from desorden import anotarse, mandar, nueva, total  # noqa: F401


def recibir(s, yo, de, que, canales):
    """Si llega un envío de después, no se da por enterada."""
    if s.anotado is None and que[0] != MARCADOR and que[1]:
        return s._replace(dinero=s.dinero + que[0]), canales
    return desorden.recibir(s, yo, de, que, canales)
