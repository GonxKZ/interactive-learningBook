from functools import cached_property

class Texto:
    def __init__(self, palabras):
        self.palabras = palabras

    @cached_property
    def distintas(self):
        print("  se cuentan")
        return len(set(self.palabras))

texto = Texto(["sol", "mar", "sol"])
print(vars(texto))
print(texto.distintas)
print(vars(texto))
print(texto.distintas)
texto.palabras.append("luz")
print(texto.distintas)
