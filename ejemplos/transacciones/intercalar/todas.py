from collections import Counter
from itertools import combinations


# region: transacciones
def traspaso(saldos):
    """Pasa 100 euros de Ana a Luis."""
    ana = saldos["ana"]; yield
    saldos["ana"] = ana - 100; yield
    luis = saldos["luis"]; yield
    saldos["luis"] = luis + 100; yield


def intereses(saldos):
    """Un 10 % para cada cuenta."""
    for cuenta in "ana", "luis":
        saldo = saldos[cuenta]; yield
        saldos[cuenta] = saldo + saldo // 10; yield
# endregion


# region: ordenes
def ordenes(pasos_1, pasos_2):
    """Todas las maneras de intercalar, como listas de 1 y 2."""
    total = pasos_1 + pasos_2
    for huecos in combinations(range(total), pasos_1):
        yield [1 if i in huecos else 2 for i in range(total)]


def ejecuta(orden):
    saldos = {"ana": 1000, "luis": 1000}
    transaccion = {1: traspaso(saldos), 2: intereses(saldos)}
    for quien in orden:
        next(transaccion[quien])
    return saldos["ana"], saldos["luis"]
# endregion


en_serie = {
    ejecuta([1] * 4 + [2] * 4): "traspaso y luego intereses",
    ejecuta([2] * 4 + [1] * 4): "intereses y luego traspaso",
}
if __name__ == "__main__":
    cuentas = Counter(ejecuta(orden) for orden in ordenes(4, 4))
    print(" ana  luis  suma  veces")
    for (ana, luis), veces in cuentas.most_common():
        nota = en_serie.get((ana, luis), "")
        fila = f"{ana:4}  {luis:4}  {ana + luis}  {veces:5}  {nota}"
        print(fila.rstrip())
    print(sum(cuentas.values()), "intercalaciones")
