class Historia:
    def __init__(self, estado):
        self.versiones = [estado]
        self.ahora = 0

    def estado(self):
        return self.versiones[self.ahora]

    def cambia(self, estado):
        del self.versiones[self.ahora + 1:]
        self.versiones.append(estado)
        self.ahora += 1

    def deshace(self):
        self.ahora = max(0, self.ahora - 1)

    def rehace(self):
        self.ahora = min(len(self.versiones) - 1, self.ahora + 1)

h = Historia(())
for palabra in ("cama", "mesa", "silla"):
    h.cambia((palabra, h.estado()))
h.deshace()
h.deshace()
print("tras deshacer dos veces:", h.estado())
h.rehace()
print("tras rehacer una:", h.estado())
h.cambia(("lámpara", h.estado()))
print("con otra cosa encima:", h.estado())
h.rehace()
print("y rehacer ya no hace nada:", h.estado())
