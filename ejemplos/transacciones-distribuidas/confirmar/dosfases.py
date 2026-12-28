"""La confirmación en dos fases, con un disco en cada máquina."""
from red import DISCO


# region: participante
class Participante:
    def __init__(self, red, sitio, puede=True):
        self.red, self.sitio, self.puede = red, sitio, puede
        self.estado = "trabajando"       # y con los cerrojos cogidos
        self.supo = None

    def prepara(self, quien):
        if self.estado != "trabajando":
            return
        if not self.puede:
            self.estado = "abortada"     # todavía puede decidirlo sola
            self.red.manda(self.sitio, quien.sitio, quien.voto, self,
                           False)
            return
        self.estado = "preparada"        # y ya no puede echarse atrás
        self.red.luego(DISCO, self.sitio, self.contesta, quien)

    def contesta(self, quien):           # el sí sale con todo en el disco
        self.red.manda(self.sitio, quien.sitio, quien.voto, self, True)

    def acaba(self, resultado):
        if self.supo is None:
            self.estado, self.supo = resultado, self.red.ahora
# endregion


# region: coordinador
class Coordinador:
    def __init__(self, red, sitio, participantes):
        self.red, self.sitio, self.todos = red, sitio, participantes
        self.votos, self.decision = {}, None

    def empieza(self):
        for p in self.todos:
            self.red.manda(self.sitio, p.sitio, p.prepara, self)

    def voto(self, quien, dice_si):
        self.votos[quien.sitio] = dice_si
        if not dice_si:
            self.decide("abortada")
        elif len(self.votos) == len(self.todos):
            self.decide("confirmada")

    def decide(self, resultado):
        if self.decision is None:
            self.decision = resultado
            self.red.luego(DISCO, self.sitio, self.avisa)

    def avisa(self):                     # con la decisión ya en el disco
        for p in self.todos:
            self.red.manda(self.sitio, p.sitio, p.acaba, self.decision)
# endregion


# region: preguntar
def se_preguntan(vivos):
    """Quien coordina no contesta. Lo que pueden concluir entre ellos."""
    for p in vivos:
        if p.estado in ("confirmada", "abortada"):
            return p.estado              # alguno se enteró
    if any(p.estado == "trabajando" for p in vivos):
        return "abortada"                # sin ese voto no pudo confirmarse
    return None                          # todos dijeron que sí
# endregion
