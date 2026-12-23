"""En cuántas mezclas cuadra el dinero con cada manera de contarlo."""

import banco
import preguntar
from mezclas import contar

for titulo, reglas, en_orden in (
    ("preguntar a cada una", preguntar, True),
    ("con marcadores", banco, True),
    ("marcadores, canales en desorden", banco, False),
):
    mezclas, mal = contar(reglas, en_orden)
    print(f"{titulo:32}{mal:11} mal de {mezclas}")
