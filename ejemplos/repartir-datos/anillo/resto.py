"""Cien mil sesiones repartidas entre unas cuantas máquinas, y lo que pasa
al añadir una más."""

from hashlib import md5

from anillo import Anillo


def numero(clave):
    return int.from_bytes(md5(clave.encode()).digest())


# region: resto
def maquina(clave, cuantas):
    return numero(clave) % cuantas
# endregion


sesiones = [f"sesion-{n}" for n in range(100_000)]


def con_el_resto(cuantas):
    return [maquina(una, cuantas) for una in sesiones]


def con_el_anillo(cuantas):
    anillo = Anillo(puntos=100)
    for n in range(cuantas):
        anillo.entra(n)
    return [anillo.de_quien(una) for una in sesiones]


def cuantas(reparto, antes, luego):
    """Las que cambian, y las que van a una máquina que ya estaba."""
    cambian = [ahora for vieja, ahora in
               zip(reparto(antes), reparto(luego)) if vieja != ahora]
    return len(cambian), sum(ahora < antes for ahora in cambian)


if __name__ == "__main__":
    print("               cambian de máquina     van a una que ya estaba")
    print("               resto     anillo          resto     anillo")
    for antes, luego in (4, 5), (10, 11), (100, 101), (4, 8):
        a, b = cuantas(con_el_resto, antes, luego)
        c, d = cuantas(con_el_anillo, antes, luego)
        print(f"de {antes:3} a {luego:3}{a / 1000:7.0f} %{c / 1000:9.0f} %"
              f"{b / 1000:13.0f} %{d / 1000:9.0f} %")
