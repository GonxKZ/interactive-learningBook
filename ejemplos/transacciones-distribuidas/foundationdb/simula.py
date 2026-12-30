"""Una confirmación en dos fases en un simulador que se repite."""
import heapq
from random import Random


# region: mundo
class Mundo:
    """La red, el disco, la hora y el azar. Fuera de aquí no hay nada."""

    def __init__(self, semilla, molesta):
        self.azar, self.molesta = Random(semilla), molesta
        self.ahora, self.cola, self.diario = 0.0, [], []

    def luego(self, espera, que, *datos):
        self.diario.append((round(self.ahora + espera, 3), que.__name__))
        heapq.heappush(self.cola, (self.ahora + espera, len(self.diario),
                                   que, datos))

    def manda(self, que, *datos):
        self.luego(self.azar.uniform(1, 20), que, *datos)

    def disco(self):
        """Lo que tarda en estar a salvo. Si se molesta, a veces mucho."""
        if self.molesta and self.azar.random() < 0.25:
            return 40
        return 1

    def corre(self):
        while self.cola:
            self.ahora, _, que, datos = heapq.heappop(self.cola)
            que(*datos)
# endregion


# region: participante
class Participante:
    def __init__(self, mundo, con_prisa):
        self.mundo, self.con_prisa = mundo, con_prisa
        self.disco, self.estado, self.vida = [], "trabajando", 0

    def prepara(self, quien):
        if self.estado != "trabajando":
            return
        self.estado = "preparada"
        self.mundo.luego(self.mundo.disco(), self.guardado, quien,
                         self.vida)
        if self.con_prisa:               # al fin y al cabo, ya casi está
            self.mundo.manda(quien.voto, self)

    def guardado(self, quien, vida):
        """Si se ha reiniciado entre medias, esto no llegó a ocurrir."""
        if vida == self.vida and self.estado == "preparada":
            self.disco.append("preparada")
            if not self.con_prisa:
                self.mundo.manda(quien.voto, self)
# endregion

    def acaba(self, resultado):
        """El aborto puede adelantar a la petición de preparar."""
        if self.estado in ("trabajando", "preparada"):
            self.estado = resultado
            self.disco.append(resultado)

    def reinicia(self, quien):
        """De lo que sabía queda lo que hay en el disco."""
        self.vida += 1
        self.estado = self.disco[-1] if self.disco else "abortada"
        if self.estado == "preparada":
            self.mundo.manda(quien.pregunta, self)


class Coordinador:
    def __init__(self, mundo):
        self.mundo, self.votos, self.decision = mundo, set(), None
        self.disco = []

    def empieza(self, todos):
        self.todos = todos
        for p in todos:
            self.mundo.manda(p.prepara, self)
        self.mundo.luego(100, self.vence)

    def voto(self, quien):
        self.votos.add(quien)
        if len(self.votos) == len(self.todos):
            self.decide("confirmada")

    def vence(self):                     # alguno no ha contestado
        self.decide("abortada")

    def decide(self, resultado):
        if self.decision is None:
            self.decision = resultado
            self.disco.append(resultado)
            for p in self.todos:
                self.mundo.manda(p.acaba, resultado)

    def pregunta(self, quien):
        if self.decision:
            self.mundo.manda(quien.acaba, self.decision)


# region: prueba
def prueba(semilla, con_prisa, molesta=False):
    """Devuelve cómo acaba cada uno, y el diario entero."""
    mundo = Mundo(semilla, molesta)
    todos = [Participante(mundo, con_prisa) for _ in range(3)]
    quien = Coordinador(mundo)
    quien.empieza(todos)
    for p in todos:                      # una de cada diez se reinicia
        if mundo.azar.random() < 0.1:
            mundo.luego(mundo.azar.uniform(0, 100), p.reinicia, quien)
    mundo.corre()
    return {p.estado for p in todos}, mundo.diario
# endregion


if __name__ == "__main__":
    VECES = 20_000
    print("                               fallan   la primera semilla")
    for nombre, con_prisa, molesta in (
            ("vota y luego guarda", True, False),
            ("lo mismo, molestando", True, True),
            ("guarda y luego vota", False, False),
            ("lo mismo, molestando", False, True)):
        malas = [s for s in range(VECES)
                 if len(prueba(s, con_prisa, molesta)[0]) > 1]
        print(f"{nombre:24}{len(malas):13}"
              f"{malas[0] if malas else 'ninguna':>17}")
    mala = next(s for s in range(VECES) if len(prueba(s, True)[0]) > 1)
    una, otra = prueba(mala, True), prueba(mala, True)
    print(f"\nla semilla {mala}, dos veces:", *sorted(una[0]))
    print(f"  {len(una[1])} sucesos, y "
          + ("todos iguales" if una == otra else "no coinciden"))
