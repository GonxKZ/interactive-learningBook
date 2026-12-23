"""Dos cajeros sin línea con el banco y una cuenta con 300 euros."""

from itertools import product

SALDO, PIDEN = 300, (100, 200)


# region: reglas
def nada(sacado, pide):
    return False


def lo_que_habia(sacado, pide):
    return sacado + pide <= SALDO


def hasta(tope):
    return lambda sacado, pide: sacado + pide <= tope


# endregion
def prueba(regla, intentos=4):
    """Todas las maneras de ir pidiendo en uno y en otro. Devuelve el
    peor saldo al juntar las cuentas y cuántas peticiones se niegan."""
    peor, negadas, total = SALDO, 0, 0
    for pedidos in product(product((0, 1), PIDEN), repeat=intentos):
        sacado = [0, 0]
        for cajero, pide in pedidos:
            total += 1
            if regla(sacado[cajero], pide):
                sacado[cajero] += pide
            else:
                negadas += 1
        peor = min(peor, SALDO - sum(sacado))
    return peor, negadas, total


for nombre, regla in (("sin línea no da dinero", nada),
                      ("hasta el último saldo que supo", lo_que_habia),
                      ("hasta 200 euros", hasta(200)),
                      ("hasta 100 euros", hasta(100))):
    peor, negadas, total = prueba(regla)
    print(f"{nombre:32} peor saldo {peor:5}"
          f"   niega {negadas:4} de {total}")
