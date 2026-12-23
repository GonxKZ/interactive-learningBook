"""Diez mil conexiones abiertas, y lo que se corta cuando algo cambia."""

import random

from tabla import llena, resto, salidas

CASILLAS = 65_537
SERVIDORES = 100
MAGLEVS = 8
azar = random.Random(2016)
conexiones = [azar.getrandbits(64) for _ in range(10_000)]


# region: elige
def elige(maquina, conexion, recuerda):
    """Lo que hace una máquina con el siguiente paquete de una conexión."""
    apuntado = maquina["apuntadas"].get(conexion)
    if apuntado in maquina["vivos"]:
        return apuntado
    servidor = maquina["tabla"][conexion % CASILLAS]
    if recuerda:
        maquina["apuntadas"][conexion] = servidor
    return servidor
# endregion


def prueba(reparte, recuerda, cae_servidor, cambian_maglevs):
    """De cada cien conexiones que iban a uno que sigue vivo, cuántas
    acaban en otro."""
    todos = {f"s{n}": salidas(f"s{n}", CASILLAS) for n in range(SERVIDORES)}
    # A todas les sale la misma, porque la llenan con la misma lista.
    tabla = reparte(todos, CASILLAS)
    maquinas = [{"apuntadas": {}, "vivos": set(todos), "tabla": tabla}
                for _ in range(MAGLEVS)]
    # El enrutador elige la máquina con otra parte del mismo número.
    antes = {c: elige(maquinas[(c >> 32) % MAGLEVS], c, recuerda)
             for c in conexiones}
    if cae_servidor:
        del todos["s7"]
        nueva = reparte(todos, CASILLAS)
        for maquina in maquinas:
            maquina.update(vivos=set(todos), tabla=nueva)
    quedan = MAGLEVS - 1 if cambian_maglevs else MAGLEVS
    cortadas = sum(
        elige(maquinas[(c >> 32) % quedan], c, recuerda) != servidor
        for c, servidor in antes.items() if servidor in todos
    )
    return 100 * cortadas / len(conexiones)


print("de cada cien conexiones, las que se cortan sin tener la culpa")
print(f"{'':34}{'cae un':>9}{'falta un':>10}{'las dos':>9}")
print(f"{'':34}{'servidor':>9}{'Maglev':>10}{'cosas':>9}")
for nombre, reparte, recuerda in (
    ("el resto de dividir", resto, False),
    ("el resto, y apuntando", resto, True),
    ("tabla de Maglev", llena, False),
    ("tabla de Maglev, y apuntando", llena, True),
):
    fila = [prueba(reparte, recuerda, *que) for que in
            ((True, False), (False, True), (True, True))]
    print(f"{nombre:34}" + "{:7.1f} %{:8.1f} %{:7.1f} %".format(*fila))
