import cheney
from cheney import MIDE, MITAD, dibuja, memoria, pide, raices, recoge


# region: lleva
def lleva_sin_nota(viejo):
    return None if viejo is None else pide(*memoria[viejo : viejo + MIDE])
# endregion


cheney.lleva = lleva_sin_nota
# region: rombo
abajo = pide("abajo")
uno, otro = pide("uno", abajo), pide("otro", abajo)
raices["arriba"] = pide("arriba", uno, otro)
# endregion
recoge(MITAD)
print("\nhabía 4 objetos y hay", (cheney.libre - MITAD) // MIDE, "copias:", dibuja(MITAD, cheney.libre))
