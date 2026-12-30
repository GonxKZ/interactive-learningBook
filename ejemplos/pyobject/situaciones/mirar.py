"""Lee la memoria de los objetos de CPython 3.14, con GIL y en una máquina de 64 bits."""

import ctypes


def palabra(direccion):
    return ctypes.c_uint64.from_address(direccion).value


def contador(direccion):
    return ctypes.c_uint32.from_address(direccion).value


def corto(direccion):
    return ctypes.c_uint16.from_address(direccion).value


def octeto(direccion):
    return ctypes.c_uint8.from_address(direccion).value


def objeto(direccion):
    return ctypes.cast(direccion, ctypes.py_object).value


def nombres(clase):
    """Los nombres de los campos, en el orden de sus huecos. La clase los guarda en un bloque aparte."""
    bloque = palabra(id(clase) + 880)
    indices = 1 << octeto(bloque + 9)
    cuantos = palabra(bloque + 24)
    return [objeto(palabra(bloque + 32 + indices + 16 * i)) for i in range(cuantos)]


def particula(direccion, clase):
    """Todas las palabras de una partícula con sitio para tres campos, en un renglón."""
    claves = nombres(clase)
    caben, hay, _, valen = (octeto(direccion + 16 + i) for i in range(4))
    huecos = [palabra(direccion + 24 + 8 * i) for i in range(caben)]
    orden = [claves[octeto(direccion + 48 + i)] for i in range(hay)] if valen else []

    def dice(i, hueco):
        if hueco == 0:
            return "0"
        return f"{claves[i]} → " + ("ella misma" if hueco == direccion else nombrar(objeto(hueco)))

    return " | ".join(
        [
            "débiles " + ("sí" if palabra(direccion - 32) else "0"),
            "__dict__ " + ("sí" if palabra(direccion - 24) else "0"),
            f"contador {contador(direccion)}",
            f"desborde {corto(direccion + 4)}",
            f"marcas {corto(direccion + 6)}",
            f"tipo {objeto(palabra(direccion + 8)).__name__}",
            f"hay {hay} de {caben}" if valen else "ya no valen",
            *(dice(i, hueco) for i, hueco in enumerate(huecos)),
            " ".join(["orden", *orden]),
        ]
    )


def nombrar(cosa):
    return cosa.__name__ if callable(cosa) else repr(cosa)
