"""Contar el dinero preguntando a cada sucursal cuánto tiene."""

from banco import MARCADOR, enviar, mandar, nueva

__all__ = ["mandar", "nueva"]


# region: preguntar
def anotarse(s, yo, canales):
    """La primera apunta lo suyo y pregunta a las demás."""
    for de, a in canales:
        if de == yo:
            canales = enviar(canales, de, a, MARCADOR)
    return s._replace(anotado=(s.dinero, ())), canales


def recibir(s, yo, de, que, canales):
    if que == MARCADOR:
        return s._replace(anotado=(s.dinero, ())), canales
    return s._replace(dinero=s.dinero + que), canales


def total(sucursales):
    return sum(s.anotado[0] for s in sucursales)
# endregion
