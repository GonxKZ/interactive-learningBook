"""Precios de un año. Se pueden subir todos los de un intervalo o
ponerlos todos al mismo, y preguntar cuánto suman."""

import random


# region: componer
# Un cambio es (fijo, mas): si `fijo` no es None, primero se pone ese
# precio, y después se suma `mas`.
NADA = (None, 0)


def despues(nuevo, viejo):
    """Hacer `viejo` y luego `nuevo`, escrito como un solo cambio."""
    fijo, mas = nuevo
    if fijo is not None:
        return nuevo                       # lo de antes ya no importa
    return viejo[0], viejo[1] + mas
# endregion


def al_reves(nuevo, viejo):
    return despues(viejo, nuevo)


# region: arbol
class Perezoso:
    def __init__(self, a, componer=despues):
        self.n, self.componer = len(a), componer
        self.suma, self.debe = [0] * (4 * self.n), [NADA] * (4 * self.n)
        for k, precio in enumerate(a):
            self.cambia(k, k + 1, (precio, 0))

    def apunta(self, v, largo, cambio):
        """El nodo queda al día. Sus hijos todavía no lo saben."""
        fijo, mas = cambio
        if fijo is not None:
            self.suma[v] = fijo * largo
        self.suma[v] += mas * largo
        if largo > 1:
            self.debe[v] = self.componer(cambio, self.debe[v])

    def cambia(self, l, r, cambio, v=1, a=0, b=None):
        b = self.n if b is None else b
        if r <= a or b <= l:
            return
        if l <= a and b <= r:
            self.apunta(v, b - a, cambio)
            return
        self.baja(v, a, b)
        m = (a + b) // 2
        self.cambia(l, r, cambio, 2 * v, a, m)
        self.cambia(l, r, cambio, 2 * v + 1, m, b)
        self.suma[v] = self.suma[2 * v] + self.suma[2 * v + 1]

    def baja(self, v, a, b):
        """Antes de pasar por aquí, los hijos se ponen al día."""
        if self.debe[v] != NADA:
            m = (a + b) // 2
            self.apunta(2 * v, m - a, self.debe[v])
            self.apunta(2 * v + 1, b - m, self.debe[v])
            self.debe[v] = NADA
# endregion

    def entre(self, l, r, v=1, a=0, b=None):
        b = self.n if b is None else b
        if r <= a or b <= l:
            return 0
        if l <= a and b <= r:
            return self.suma[v]
        self.baja(v, a, b)
        m = (a + b) // 2
        return (self.entre(l, r, 2 * v, a, m)
                + self.entre(l, r, 2 * v + 1, m, b))


for nombre, componer in (("el último gana", despues),
                         ("al revés", al_reves)):
    azar, bien = random.Random(2), 0
    a = [azar.randrange(100) for _ in range(365)]
    t = Perezoso(a, componer)
    for _ in range(2000):
        l = azar.randrange(365)
        r = azar.randint(l + 1, 365)
        if azar.random() < 0.5:
            cambio = (azar.randrange(100), 0)
            a[l:r] = [cambio[0]] * (r - l)
        else:
            cambio = (None, azar.randint(-9, 9))
            a[l:r] = [x + cambio[1] for x in a[l:r]]
        t.cambia(l, r, cambio)
        l = azar.randrange(365)
        r = azar.randint(l + 1, 365)
        bien += t.entre(l, r) == sum(a[l:r])
    print(f"componiendo {nombre:15} {bien:5} de 2000 bien")

t = Perezoso([10] * 365)
t.cambia(0, 365, (None, 1))
print("\nse suben los 365 y queda apuntado en",
      sum(debe != NADA for debe in t.debe), "nodo")
print("se pregunta por un día, que vale", t.entre(100, 101),
      "\ny ahora está apuntado en",
      sum(debe != NADA for debe in t.debe), "nodos")
