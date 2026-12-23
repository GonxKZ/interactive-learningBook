class Cuenta:
    def __init__(self, titular):
        self.titular = titular
        self.apuntes = []


def apuntar(cuenta, importe):
    cuenta.apuntes.append(importe)
    cuenta = None


ana = Cuenta("Ana")
otra = ana
apuntar(otra, 30)
print(ana.apuntes)
ana = None
otra = None
print("fin")
