from itertools import permutations
from threading import Event, Lock, Thread

# region: variable
class UnaVez:
    """Una variable a la que solo se le da valor una vez. Quien la lee antes, espera."""
    def __init__(self):
        self.tiene_valor = Event()
        self.turno = Lock()

    def da(self, valor):
        with self.turno:
            if self.tiene_valor.is_set():
                raise ValueError(f"ya valía {self.valor}")
            self.valor = valor
            self.tiene_valor.set()

    def lee(self):
        self.tiene_valor.wait()
        return self.valor
# endregion

# region: tareas
def cuenta(orden):
    base, impuesto, total = UnaVez(), UnaVez(), UnaVez()
    tareas = {
        "suma": lambda: total.da(base.lee() + impuesto.lee()),
        "impuesto": lambda: impuesto.da(base.lee() * 21 // 100),
        "base": lambda: base.da(200),
    }
    for nombre in orden:
        Thread(target=tareas[nombre]).start()
    return total.lee()
# endregion

for orden in permutations(["suma", "impuesto", "base"]):
    print(", ".join(orden), "->", cuenta(orden))

otra = UnaVez()
otra.da(200)
try:
    otra.da(300)
except ValueError as error:
    print("un segundo valor no se acepta:", error)
