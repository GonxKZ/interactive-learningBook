"""Un árbol de segmentos de abajo arriba, con cualquier operación."""

import random


# region: arbol
class Segmentos:
    """`junta` tiene que ser asociativa, y `nada` no debe cambiar nada."""

    def __init__(self, a, junta, nada):
        self.n, self.junta, self.nada = len(a), junta, nada
        self.t = [nada] * self.n + list(a)     # las hojas, detrás
        for v in range(self.n - 1, 0, -1):
            self.t[v] = junta(self.t[2 * v], self.t[2 * v + 1])

    def pon(self, k, valor):
        v = k + self.n
        self.t[v] = valor
        while v > 1:
            v //= 2
            self.t[v] = self.junta(self.t[2 * v], self.t[2 * v + 1])

    def entre(self, l, r):
        """De la l a la r, sin contar la r, y los nodos que ha usado."""
        izquierda, derecha, usa = self.nada, self.nada, []
        l, r = l + self.n, r + self.n
        while l < r:
            if l % 2:                          # l es hijo derecho
                izquierda = self.junta(izquierda, self.t[l])
                usa.append(l)
                l += 1
            if r % 2:
                r -= 1
                derecha = self.junta(self.t[r], derecha)
                usa.append(r)
            l, r = l // 2, r // 2
        return self.junta(izquierda, derecha), usa
# endregion


azar = random.Random(6)
for nombre, junta, nada, saca in (
        ("mínimo", min, float("inf"), lambda: azar.randrange(1000)),
        ("suma", lambda a, b: a + b, 0, lambda: azar.randrange(1000)),
        ("juntar textos", lambda a, b: a + b, "",
         lambda: azar.choice("abcdefgh"))):
    bien = peor = van = 0
    for n in range(1, 41):
        a = [saca() for _ in range(n)]
        t = Segmentos(a, junta, nada)
        for _ in range(5):
            k = azar.randrange(n)
            a[k] = saca()
            t.pon(k, a[k])
        for l in range(n):
            for r in range(l + 1, n + 1):
                sale, usa = t.entre(l, r)
                buena = nada
                for x in a[l:r]:
                    buena = junta(buena, x)
                bien += sale == buena
                van += 1
                pisos = [v.bit_length() for v in usa]
                peor = max(peor, *(pisos.count(p) for p in pisos))
    print(f"{nombre:14} {bien} de {van} bien,"
          f" y {peor} nodos por piso como mucho")

trece = Segmentos(list("ABCDEFGHIJKLM"), lambda a, b: a + b, "")
print("\ncon trece letras, los nodos del 1 al 12:")
print(" ".join(trece.t[1:13]))
print("de la C a la L:", *trece.entre(2, 12))
