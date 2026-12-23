"""Poner cámaras en los cruces para ver todas las calles."""

import random


# region: parejas
def por_parejas(calles):
    """Mientras quede una calle sin ver, cámaras en sus dos puntas."""
    camaras = set()
    for a, b in calles:
        if a not in camaras and b not in camaras:
            camaras |= {a, b}
    return camaras
# endregion


# region: exacta
def exacta(calles, puestas=frozenset(), record=None):
    """Para ver la primera calle que falta hay que poner una cámara en
    una punta o en la otra. Se prueban las dos."""
    falta = next((c for c in calles
                  if c[0] not in puestas and c[1] not in puestas), None)
    if falta is None:
        return puestas
    if record is not None and len(puestas) + 1 >= len(record):
        return record                       # ya no va a ser mejor
    for punta in falta:
        record = exacta(calles, puestas | {punta}, record)
    return record
# endregion


azar = random.Random(9)
veces = []
for _ in range(300):
    calles = list({tuple(sorted(azar.sample(range(18), 2)))
                   for _ in range(30)})
    calles.sort()
    azar.shuffle(calles)
    mejor, rapida = len(exacta(calles)), por_parejas(calles)
    assert all(a in rapida or b in rapida for a, b in calles)
    veces.append(len(rapida) / mejor)
print("300 barrios de 18 cruces")
print(f"de media, {sum(veces) / 300:.2f} veces las cámaras justas")
print(f"en el peor barrio, {max(veces):.2f}")
sueltas = [(2 * n, 2 * n + 1) for n in range(6)]
print(f"con seis calles que no se tocan, {len(por_parejas(sueltas))}"
      f" y bastaban {len(exacta(sueltas))}")
