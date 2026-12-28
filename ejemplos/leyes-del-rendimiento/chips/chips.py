# region: modelos
def simetrico(f, n, r):
    """n/r núcleos iguales, cada uno hecho con r piezas."""
    nucleo = r ** 0.5
    return 1 / ((1 - f) / nucleo + f * r / (nucleo * n))


def asimetrico(f, n, r):
    """Un núcleo de r piezas y, a su lado, n - r de una sola."""
    grande = r ** 0.5
    return 1 / ((1 - f) / grande + f / (grande + n - r))
# endregion


for f in (0.5, 0.9, 0.975, 0.99):
    print(f"{f:.1%} repartible, 256 piezas".replace(".", ","))
    for chip in simetrico, asimetrico:
        r = max(range(1, 257), key=lambda r: chip(f, 256, r))
        print(f"  {chip.__name__:<11} r = {r:3} "
              f"{chip(f, 256, r):6.1f} veces")
