"""Otro programa que se entera de los cambios leyendo el registro."""

from collections import defaultdict

from cortar import nuevo_disco, saldos
from motor import SALDOS
from registro import MIDE, Clase, descodifica, suma_de, vale
from ver import CUENTAS, Contado, historia, nombra


# region: copia
def cambios(disco):
    """Lo que ha confirmado cada transacción, en orden de confirmación."""
    a_medias, lsn, suma = defaultdict(list), MIDE, 0
    while vale(datos := disco.lee("registro", lsn, MIDE), suma):
        r = descodifica(datos)
        if r.clase in (Clase.CAMBIO, Clase.COMPENSA):
            cuenta = r.pagina * SALDOS + r.hueco
            a_medias[r.tx].append((cuenta, r.nuevo - r.viejo))
        elif r.clase == Clase.CONFIRMA:
            yield r.tx, a_medias.pop(r.tx)
        lsn, suma = lsn + MIDE, suma_de(datos)
# endregion


disco = nuevo_disco()
motor = Contado(disco)
motor.callado = True
historia(motor)
copia = [100] * 6
for tx, lista in cambios(disco):
    for cuenta, cuanto in lista:
        copia[cuenta] += cuanto
    print(f"T{tx} ", *(f"{CUENTAS[c]} {n:+} " for c, n in lista))
print("la copia:", nombra(copia))
print("el motor:", nombra(saldos(motor)))
