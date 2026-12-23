"""Las dos caras de Paxos, para decidir un solo valor."""


# region: aceptador
class Aceptador:
    def __init__(self, prometido=0, aceptada=None):
        self.prometido = prometido  # con un número menor no acepta nada
        self.aceptada = aceptada    # la última que aceptó, (número, valor)

    def prepara(self, n):
        """Promete, y cuenta lo que tenía aceptado. O se calla."""
        if n > self.prometido:
            self.prometido = n
            return "promete", n, self.aceptada

    def acepta(self, n, valor):
        """Acepta, si no ha prometido otra cosa. O se calla."""
        if n >= self.prometido:
            self.prometido = n
            self.aceptada = n, valor
            return "aceptada", n, valor
# endregion


# region: proponente
def que_propone(promesas, mio):
    """Con la mayoría de las promesas delante, qué valor puede proponer."""
    aceptadas = [aceptada for aceptada in promesas if aceptada]
    if aceptadas:
        n, valor = max(aceptadas)   # la de número más alto
        return valor
    return mio
# endregion
