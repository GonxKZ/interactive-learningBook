"""El aceptador de una lista de decisiones. Una promesa vale para todas las
posiciones, y lo aceptado se guarda en cada una."""


# region: aceptador
class Aceptador:
    def __init__(self):
        self.prometido = 0
        self.aceptadas = {}         # posición → (número, orden)

    def prepara(self, n, desde):
        """Una sola promesa para todas las posiciones que vengan."""
        if n > self.prometido:
            self.prometido = n
            return {donde: aceptada
                    for donde, aceptada in self.aceptadas.items()
                    if donde >= desde}

    def acepta(self, n, donde, orden):
        if n >= self.prometido:
            self.prometido = n
            self.aceptadas[donde] = n, orden
            return True
# endregion
