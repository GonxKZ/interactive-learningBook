"""El diálogo «Nuevo lienzo», con el ancho y el alto atados a 3:2."""


# region: atados
class Campo:
    """Cada campo conoce al otro y lo corrige cuando cambia."""

    def __init__(self, cuenta):
        self.valor, self.otro, self.cuenta = 0, None, cuenta
        self.cambios = 0

    def pon(self, valor):
        if valor == self.valor:
            return
        self.valor = valor
        self.cambios += 1
        self.otro.pon(self.cuenta(valor))
# endregion


# region: mediador
class Dialogo:
    """Los campos no se conocen. Avisan aquí, y aquí se decide."""

    def __init__(self):
        self.ancho = self.alto = self.cambios = 0

    def escribe_ancho(self, valor):
        self.ancho, self.alto = valor, valor * 2 // 3
        self.cambios += 2
# endregion


ancho, alto = Campo(lambda v: v * 2 // 3), Campo(lambda v: v * 3 // 2)
ancho.otro, alto.otro = alto, ancho
ancho.pon(100)
print("se escribe un ancho de 100")
print(f"  atados entre sí  {ancho.valor} x {alto.valor}, "
      f"tras {ancho.cambios + alto.cambios} cambios")
dialogo = Dialogo()
dialogo.escribe_ancho(100)
print(f"  con un mediador  {dialogo.ancho} x {dialogo.alto}, "
      f"tras {dialogo.cambios} cambios")
