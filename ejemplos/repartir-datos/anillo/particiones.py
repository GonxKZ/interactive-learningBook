"""El círculo cortado en trozos iguales, como en Riak. Las claves no
cambian nunca de trozo, y lo que cambia de dueño son los trozos."""

from collections import Counter
from random import Random

azar = Random(15)


# region: entra
class Particiones:
    def __init__(self, cuantas, primera):
        self.duena = [primera] * cuantas

    def entra(self, nueva):
        """Le quita trozos a quien más tenga, hasta tener los suyos."""
        cuentas = Counter(self.duena)
        for _ in range(len(self.duena) // (len(cuentas) + 1)):
            (rica, _), = cuentas.most_common(1)
            suyos = [n for n, una in enumerate(self.duena) if una == rica]
            self.duena[azar.choice(suyos)] = nueva
            cuentas[rica] -= 1
# endregion


if __name__ == "__main__":
    reparto = Particiones(64, "a")
    print("máquinas   trozos de cada una      cambian")
    for nueva in "bcdef":
        antes = list(reparto.duena)
        reparto.entra(nueva)
        cambian = sum(una != otra
                      for una, otra in zip(antes, reparto.duena))
        cuentas = Counter(reparto.duena)
        cada = " ".join(str(cuentas[una]) for una in sorted(cuentas))
        print(f"{len(cuentas):8}   {cada:20}{cambian:11}")
