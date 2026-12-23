"""¿Acaban bien justo las intercalaciones que no tienen ciclo?"""
from collections import Counter
from graphlib import CycleError

from grafo import en_que_orden
from todas import ejecuta, en_serie, ordenes

PASOS = "r{0}(A)", "w{0}(A)", "r{0}(B)", "w{0}(B)"


def tiene_ciclo(orden):
    dados = Counter()
    historia = []
    for tx in orden:
        historia.append(PASOS[dados[tx]].format(tx))
        dados[tx] += 1
    try:
        en_que_orden(" ".join(historia))
    except CycleError:
        return True
    return False


cuentas = Counter(
    (tiene_ciclo(orden), ejecuta(orden) in en_serie)
    for orden in ordenes(4, 4))
for (ciclo, bien), veces in sorted(cuentas.items()):
    print(f"{'con' if ciclo else 'sin'} ciclo, "
          f"{'como en serie' if bien else 'otra cosa'}: {veces}")
