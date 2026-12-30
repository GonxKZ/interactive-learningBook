"""El ejercicio: que quien coordina también se pueda reiniciar."""
from simula import Coordinador, Mundo, Participante


# region: coordinador
class ConDisco(Coordinador):
    vida = 0

    def decide(self, resultado):
        if self.decision is None:
            self.decision = resultado
            self.mundo.luego(self.mundo.disco(), self.guardada, resultado,
                             self.vida)

    def guardada(self, resultado, vida):
        if vida == self.vida:            # hasta aquí no lo sabe nadie
            self.disco.append(resultado)
            self.avisa(resultado)

    def avisa(self, resultado):
        for p in self.todos:
            self.mundo.manda(p.acaba, resultado)

    def pregunta(self, quien):
        if self.disco:                   # y no lo que esté pensando
            self.mundo.manda(quien.acaba, self.disco[-1])

    def reinicia(self):
        self.vida += 1
        self.votos, self.decision = set(), None
        if self.disco:                   # por si no salieron los avisos
            self.decision = self.disco[-1]
            self.avisa(self.decision)
        else:                            # no se ha confirmado en ninguna
            self.decide("abortada")
# endregion


class SinDisco(Coordinador):
    """El de antes. Al despertar no recuerda haber decidido nada."""

    def reinicia(self):
        self.votos, self.decision = set(), None
        self.decide("abortada")


def prueba(semilla, tipo):
    mundo = Mundo(semilla, molesta=True)
    todos = [Participante(mundo, con_prisa=False) for _ in range(3)]
    quien = tipo(mundo)
    quien.empieza(todos)
    for p in todos:
        if mundo.azar.random() < 0.1:
            mundo.luego(mundo.azar.uniform(0, 100), p.reinicia, quien)
    if mundo.azar.random() < 0.3:
        mundo.luego(mundo.azar.uniform(0, 100), quien.reinicia)
    mundo.corre()
    return frozenset(p.estado for p in todos)


VECES = 20_000
print("                 confirmada   abortada   alguno espera   distintos")
for nombre, tipo in ("sin disco", SinDisco), ("con disco", ConDisco):
    cuenta = [0, 0, 0, 0]
    for semilla in range(VECES):
        final = prueba(semilla, tipo)
        if {"confirmada", "abortada"} <= final:
            cuenta[3] += 1
        elif "preparada" in final or "trabajando" in final:
            cuenta[2] += 1
        else:
            cuenta["abortada" in final] += 1
    print(f"{nombre:14}{cuenta[0]:13}{cuenta[1]:11}{cuenta[2]:16}"
          f"{cuenta[3]:12}")
