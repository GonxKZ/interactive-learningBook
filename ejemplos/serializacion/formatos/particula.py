"""La partícula del libro, y una nube de ellas."""

from typing import NamedTuple


# region: particula
class Particula(NamedTuple):
    id: int         # las siete ocupan 4 bytes en la memoria de C
    x: float
    y: float
    vx: float
    vy: float
    color: int      # alfa, rojo, verde y azul
    edad: int


UNA = Particula(7, 1.5, -2.25, 0.5, 0.0, 0xFFFF8000, 300)
# endregion


def nube(cuantas):
    """Unas cuantas con números corrientes, que caben en un float."""
    return [Particula(i, (i * 37 % 4001) / 8, (i * 91 % 3001) / 8,
                      (i * 13 % 65 - 32) / 64, (i * 29 % 65 - 32) / 64,
                      0xFF000000 | i * 2654435761 % 2**24, i % 600)
            for i in range(cuantas)]
