"""A quién invitar para que nadie coincida con su jefe."""

from itertools import combinations

# region: empresa
MANDA_EN = {
    "Alba": ["Bruno", "Carla", "Diego"],
    "Bruno": ["Elena", "Fermín"],
    "Carla": ["Gema"],
    "Diego": [],
    "Elena": [],
    "Fermín": ["Hugo", "Inés"],
    "Gema": ["Jaime", "Karen", "Luis"],
    "Hugo": [], "Inés": [], "Jaime": [], "Karen": [], "Luis": [],
}
# endregion


# region: dos-numeros
def fiesta(quien):
    """La mejor fiesta con `quien` y los suyos, si va y si no va."""
    va, no_va = [quien], []
    for otro in MANDA_EN[quien]:
        si, no = fiesta(otro)
        va += no
        no_va += max(si, no, key=len)
    return va, no_va
# endregion


def probando():
    parejas = [(jefe, uno) for jefe, suyos in MANDA_EN.items()
               for uno in suyos]
    for cuantos in range(len(MANDA_EN), 0, -1):
        for grupo in combinations(MANDA_EN, cuantos):
            if not any(a in grupo and b in grupo for a, b in parejas):
                return cuantos


va, no_va = fiesta("Alba")
print(f"si va Alba, {len(va)}:", ", ".join(sorted(va)))
print(f"si no va, {len(no_va)}:", ", ".join(sorted(no_va)))
print("probando todos los grupos sale", probando())
