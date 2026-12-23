"""Dos pruebas de un juego que guarda la puntuación en un único objeto."""


# region: unico
class Marcador:
    unico = None

    def __init__(self):
        self.puntos = 0

    @classmethod
    def el(cls):
        if cls.unico is None:
            cls.unico = cls()
        return cls.unico


def recoge_moneda():
    Marcador.el().puntos += 10
# endregion


# region: pruebas
def prueba_moneda():
    recoge_moneda()
    assert Marcador.el().puntos == 10


def prueba_empieza_a_cero():
    assert Marcador.el().puntos == 0
# endregion


# region: parametro
def recoge_moneda_en(marcador):
    marcador.puntos += 10


def prueba_moneda_en():
    marcador = Marcador()
    recoge_moneda_en(marcador)
    assert marcador.puntos == 10


def prueba_empieza_a_cero_en():
    assert Marcador().puntos == 0
# endregion


def pasa(pruebas):
    Marcador.unico = None
    salen = []
    for prueba in pruebas:
        try:
            prueba()
            salen.append("bien")
        except AssertionError:
            salen.append("MAL")
    return ", ".join(salen)


con_unico = [prueba_empieza_a_cero, prueba_moneda]
con_parametro = [prueba_empieza_a_cero_en, prueba_moneda_en]
for nombre, pruebas in [("con el único", con_unico),
                        ("con un parámetro", con_parametro)]:
    print(f"{nombre:17} en orden: {pasa(pruebas)}   "
          f"al revés: {pasa(pruebas[::-1])}")
