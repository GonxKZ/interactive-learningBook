"""Un sistema de actores en un solo hilo. Cada actor es un generador que se para en `yield` a esperar."""
from collections import deque
from copy import deepcopy

# region: sistema
class Sistema:
    def __init__(self):
        self.actores, self.buzones, self.vigilantes = {}, {}, {}
        self.turnos = deque()

    def crea(self, nombre, comportamiento, vigilante=None):
        self.actores[nombre] = comportamiento
        self.buzones[nombre] = deque()
        self.vigilantes[nombre] = vigilante
        next(comportamiento)

    def envia(self, nombre, mensaje):
        if nombre in self.actores:
            self.buzones[nombre].append(deepcopy(mensaje))
            self.turnos.append(nombre)

    def marcha(self):
        while self.turnos:
            nombre = self.turnos.popleft()
            if nombre not in self.actores:
                continue
            try:
                self.actores[nombre].send(self.buzones[nombre].popleft())
            except Exception as motivo:
                self.muere(nombre, motivo)

    def para_a_los_de(self, vigilante):
        for nombre in [n for n in self.actores if self.vigilantes[n] == vigilante]:
            print("  se para", nombre)
            self.actores.pop(nombre).close()
            self.para_a_los_de(nombre)

    def muere(self, nombre, motivo):
        del self.actores[nombre]
        print(f"  muere {nombre}: {motivo}. Sin leer, {len(self.buzones[nombre])}")
        self.para_a_los_de(nombre)
        self.envia(self.vigilantes[nombre], ("ha muerto", nombre))
# endregion
