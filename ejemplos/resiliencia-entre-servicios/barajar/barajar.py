"""Un cliente tumba a sus trabajadores. ¿A quién se lleva por delante?"""

import hashlib
from collections import Counter
from itertools import combinations
from math import comb


# region: cuenta
def compartidos(trabajadores, tamano):
    """De todas las particiones, cuántas tienen 0, 1, 2… en común con una."""
    una = set(range(tamano))
    return Counter(
        len(una.intersection(otra))
        for otra in combinations(range(trabajadores), tamano)
    )
# endregion


print("ocho trabajadores, dos por cliente:", comb(8, 2), "parejas")
for comunes, cuantas in sorted(compartidos(8, 2).items()):
    print(f"  {cuantas:2} comparten {comunes}")

print("Route 53, cuatro de 2048:", f"{comb(2048, 4):,}".replace(",", " "))


# region: elegir
def particion(cliente, trabajadores, tamano):
    """La misma siempre para el mismo cliente, sin apuntarla en ningún sitio."""
    def nota(trabajador):
        return hashlib.sha256(f"{cliente}/{trabajador}".encode()).digest()
    return frozenset(sorted(range(trabajadores), key=nota)[:tamano])
# endregion


print("mil clientes, y el cliente 0 tumba a los suyos")
print("trabajadores  por cliente  sin ninguno  con alguno menos")
for trabajadores, tamano in (8, 2), (16, 2), (16, 4), (64, 4):
    malo = particion(0, trabajadores, tamano)
    toca = Counter(
        len(malo & particion(cliente, trabajadores, tamano))
        for cliente in range(1, 1000)
    )
    algo = sum(toca.values()) - toca[0] - toca[tamano]
    print(f"{trabajadores:12}{tamano:13}{toca[tamano]:13}{algo:18}")
