"""El programa de 1998. Nadie sabe ya por qué hace algunas cosas."""


def precio(km, maletas):
    if km < 500 and maletas == 2:
        maletas = 1
    return int(km * 0.11 + maletas * 30)


def asiento(nombre):
    return f"{len(nombre) % 30 + 1}C"


def factura(euros):
    return f"FACTURA {euros:>8} EUR"
