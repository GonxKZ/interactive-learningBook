"""Paxos Commit. Cada voto se elige con Paxos entre varias máquinas."""
from red import DISCO


# region: aceptador
class Aceptador:
    """Guarda, de cada participante, el último voto que ha aceptado."""

    def __init__(self, red, sitio, cuantos):
        self.red, self.sitio, self.cuantos = red, sitio, cuantos
        self.promesa, self.votos = 0, {}

    def voto(self, papeleta, votos, avisar):             # fase 2a
        if papeleta < self.promesa:
            return
        self.promesa = papeleta
        for quien, dice_si in votos.items():
            self.votos[quien] = (papeleta, dice_si)
        de_esta = [v for v in self.votos.values() if v[0] == papeleta]
        if len(de_esta) == self.cuantos:         # una escritura para todos
            self.red.luego(DISCO, self.sitio, self.contesta, avisar,
                           papeleta, dict(self.votos))

    def contesta(self, avisar, papeleta, votos):         # fase 2b
        for destino in avisar:
            self.red.manda(self.sitio, destino.sitio, destino.aceptado,
                           self.sitio, papeleta, votos)

    def releva(self, papeleta, lider):                   # fase 1
        if papeleta > self.promesa:
            self.promesa = papeleta
            self.red.luego(DISCO, self.sitio, self.promete, papeleta,
                           lider)

    def promete(self, papeleta, lider):
        self.red.manda(self.sitio, lider.sitio, lider.prometido,
                       self.sitio, papeleta, dict(self.votos))
# endregion


# region: escrutinio
class Escrutinio:
    """Con los mismos votos en una mayoría, ya está decidido."""

    def __init__(self, mayoria):
        self.mayoria, self.oido, self.hecho = mayoria, {}, False

    def suma(self, de, papeleta, votos):
        self.oido.setdefault(papeleta, set()).add(de)
        if self.hecho or len(self.oido[papeleta]) < self.mayoria:
            return None
        self.hecho = True
        todos_si = all(dice_si for _, dice_si in votos.values())
        return "confirmada" if todos_si else "abortada"
# endregion


# region: participante
class Participante:
    def __init__(self, red, sitio, mayoria, puede=True):
        self.red, self.sitio, self.puede = red, sitio, puede
        self.estado, self.supo = "trabajando", None
        self.escrutinio = Escrutinio(mayoria)

    def prepara(self, aceptadores, avisar):
        if self.estado == "trabajando":
            self.estado = "preparada"
            self.red.luego(DISCO, self.sitio, self.vota, aceptadores,
                           avisar)

    def vota(self, aceptadores, avisar):     # y no a quien coordina
        for a in aceptadores:
            self.red.manda(self.sitio, a.sitio, a.voto, 0,
                           {self.sitio: self.puede}, avisar)
# endregion

    def acaba(self, resultado):
        if self.supo is None:
            self.estado, self.supo = resultado, self.red.ahora

    def aceptado(self, de, papeleta, votos):     # la variante rápida
        resultado = self.escrutinio.suma(de, papeleta, votos)
        if resultado:
            self.acaba(resultado)


# region: lider
class Lider:
    """Puede serlo cualquiera, porque los votos no los guarda él."""

    def __init__(self, red, sitio, participantes, aceptadores):
        self.red, self.sitio = red, sitio
        self.todos, self.aceptadores = participantes, aceptadores
        self.mayoria = len(aceptadores) // 2 + 1
        self.escrutinio, self.promesas = Escrutinio(self.mayoria), {}

    def aceptado(self, de, papeleta, votos):
        resultado = self.escrutinio.suma(de, papeleta, votos)
        if resultado:
            for p in self.todos:
                self.red.manda(self.sitio, p.sitio, p.acaba, resultado)

    def releva(self, papeleta):              # el de antes no contesta
        for a in self.aceptadores:
            self.red.manda(self.sitio, a.sitio, a.releva, papeleta, self)

    def prometido(self, de, papeleta, votos):
        self.promesas[de] = votos
        if len(self.promesas) != self.mayoria:
            return
        votos = {}
        for p in self.todos:                 # lo aceptado se respeta
            vistos = [v[p.sitio] for v in self.promesas.values()
                      if p.sitio in v]
            votos[p.sitio] = max(vistos)[1] if vistos else False
        for a in self.aceptadores:
            self.red.manda(self.sitio, a.sitio, a.voto, papeleta, votos,
                           [self])
# endregion
