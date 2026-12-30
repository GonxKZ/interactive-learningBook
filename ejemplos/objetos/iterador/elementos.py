"""Recorrer un conjunto sin saber cómo está guardado, de las dos maneras."""

# region: conjunto
class Conjunto:
    def __init__(self, *numeros):
        self.bits = sum(1 << n for n in set(numeros))

    def elementos(self):
        for n in range(self.bits.bit_length()):
            if self.bits >> n & 1:
                yield n

    def con_cada_uno(self, cuerpo):
        for n in range(self.bits.bit_length()):
            if self.bits >> n & 1:
                cuerpo(n)
# endregion

# region: usa
dias = Conjunto(17, 3, 24)

for dia in dias.elementos():
    print(dia, end=" ")

dias.con_cada_uno(lambda dia: print(dia, end=" "))
print()
# endregion

# region: a-la-vez
otros = Conjunto(3, 17, 30)
print(all(uno == otro for uno, otro in zip(dias.elementos(), otros.elementos())))
# endregion
