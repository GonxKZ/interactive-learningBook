"""Escribir cuando no contestan los que tocaba, y devolverlo después."""


class Maquina:
    def __init__(self, nombre):
        self.nombre, self.viva = nombre, True
        self.datos, self.notas = {}, []

    def __repr__(self):
        return self.nombre


CIRCULO = [Maquina(letra) for letra in "ABCDEF"]
N, R, W = 3, 2, 2


# region: relajado
def escribe(clave, dato, relajado):
    """En las N primeras, o si se relaja, en las N primeras vivas."""
    suyas, resto = CIRCULO[:N], CIRCULO[N:]
    caidas = [una for una in suyas if not una.viva]
    vivas = [una for una in suyas if una.viva]
    prestadas = list(zip([m for m in resto if m.viva], caidas))
    if not relajado:
        prestadas = []
    if len(vivas) + len(prestadas) < W:
        return "no se puede"
    for una in vivas:
        una.datos[clave] = dato
    for otra, duena in prestadas:
        otra.notas.append((duena, clave, dato))
    return f"escrito en {vivas + [otra for otra, _ in prestadas]}"


def devuelve(maquina):
    """Lo que hace de vez en cuando quien guarda algo de otra."""
    for duena, clave, dato in list(maquina.notas):
        if duena.viva:
            duena.datos[clave] = max(dato, duena.datos.get(clave, (0,)))
            maquina.notas.remove((duena, clave, dato))
# endregion


def lee(clave):
    """Pregunta a las N primeras vivas y le basta con las R primeras."""
    vivas = [una for una in CIRCULO if una.viva][:N]
    return max(una.datos.get(clave, (0, "nada")) for una in vivas[:R])[1]


if __name__ == "__main__":
    a, b, c, d, e, f = CIRCULO
    escribe("carrito", (1, "un libro"), relajado=False)
    a.viva = b.viva = False
    print("con A y B caídas, sin relajar: ",
          escribe("carrito", (2, "dos libros"), relajado=False))
    print("con A y B caídas, relajado:    ",
          escribe("carrito", (2, "dos libros"), relajado=True))
    a.viva = b.viva = True
    c.viva = False
    print("vuelven A y B y cae C, se lee: ", lee("carrito"))
    for otra in d, e:
        devuelve(otra)
    print("D y E devuelven lo suyo:       ", lee("carrito"))
