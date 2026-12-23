"""Una entrada que está en la mayoría y aun así se pierde. Es la figura 8
del artículo, con los cinco servidores y sus mensajes."""

import sys

from servidor import Entrada, Servidor

CUIDADO = sys.argv[1:] != ["contando"]
grupo = {n: Servidor(f"S{n}", [Entrada(1, "a")], 1) for n in range(1, 6)}
aplicadas = {}                  # posición → la orden que alguien aplicó


def dibuja(que):
    print(que)
    for uno in grupo.values():
        fila = " ".join(f"{e.mandato}:{e.orden}" for e in uno.registro)
        manda = "líder" if uno.papel == "líder" else ""
        print(f"   {uno.nombre}  {fila:14}{manda}".rstrip())


def elige(n, votantes):
    """`n` se presenta, y solo le llegan sus mensajes a unos cuantos."""
    uno = grupo[n]
    uno.se_entera(uno.mandato + 1)
    uno.voto = uno.nombre
    votos = 1 + sum(grupo[otro].pide_el_voto(uno.mandato, uno.nombre,
                                             uno.ultima())[1]
                    for otro in votantes)
    uno.papel = "líder" if votos >= 3 else "candidato"
    return votos


def copia(n, otros):
    """El líder manda todo su registro a unos cuantos."""
    lider = grupo[n]
    return [otro for otro in otros
            if grupo[otro].anade(lider.mandato, (0, 0), lider.registro,
                                 lider.confirmado)[1]]


# region: confirmar
def confirma(n, la_tienen):
    """El líder mira qué entradas tiene ya una mayoría."""
    lider = grupo[n]
    for donde in range(len(lider.registro), lider.confirmado, -1):
        de_ahora = lider.registro[donde - 1].mandato == lider.mandato
        if len(la_tienen) + 1 >= 3 and (de_ahora or not CUIDADO):
            lider.confirmado = donde        # y con ella, las de detrás
            break
    aplica(lider)
# endregion


def aplica(uno):
    for donde in range(1, uno.confirmado + 1):
        orden = uno.registro[donde - 1].orden
        antes = aplicadas.setdefault(donde, orden)
        if antes != orden:
            print(f"   {uno.nombre} aplica «{orden}» en la {donde},"
                  f" y ya se había aplicado «{antes}»")


def cae(n):
    grupo[n].papel = "apagado"


elige(1, [2, 3])
grupo[1].registro.append(Entrada(2, "b"))
copia(1, [2])
dibuja("S1 manda en el mandato 2, y su entrada solo llega a S2")

cae(1)
for n in 3, 4, 5:
    grupo[n].se_entera(2)
elige(5, [3, 4])
grupo[5].registro.append(Entrada(3, "c"))
dibuja("S1 se apaga, y S5 gana el 3 con los votos de S3 y S4")

cae(5)
for n in 1, 2:
    grupo[n].se_entera(3)
elige(1, [2, 3])
la_tienen = copia(1, [2, 3])
dibuja("S5 se apaga, S1 gana el 4 y lleva su entrada a S3")
confirma(1, la_tienen)
print(f"   S1 da por confirmada hasta la {grupo[1].confirmado}"
      + " (ninguna)" * (not grupo[1].confirmado))

if CUIDADO:
    grupo[1].registro.append(Entrada(4, "d"))
    confirma(1, copia(1, [2, 3]))
    dibuja("S1 añade una de su mandato y la copia")
    print(f"   S1 da por confirmada hasta la {grupo[1].confirmado}")
    cae(1)
    grupo[5].se_entera(4)
    print(f"S1 se apaga. S5 se presenta al 5 y saca"
          f" {elige(5, [2, 3, 4])} votos de 5")
else:
    cae(1)
    grupo[5].se_entera(4)
    votos = elige(5, [2, 3, 4])
    grupo[5].registro.append(Entrada(5, "e"))
    la_tienen = copia(5, [2, 3, 4])
    dibuja(f"S1 se apaga, y S5 gana el 5 con {votos} votos")
    confirma(5, la_tienen)
