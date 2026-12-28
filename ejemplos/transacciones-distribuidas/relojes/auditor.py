"""Se ingresa en una cuenta, y después se saca de la otra. ¿Cuánto hay?"""
from hibrido import Hibrido


# region: auditor
def con_hibridos(ingreso, retirada, madrid, bogota):
    """Cada uno marca con lo que dice su nodo, y contesta enseguida."""
    return (madrid.ahora(ingreso)[0], bogota.ahora(retirada)[0])


def con_espera(ingreso, retirada, madrid, bogota, margen=100):
    """La hora más tardía posible, y no se contesta hasta que ha pasado."""
    una = ingreso + madrid.desvio + margen
    contestado = una + margen - madrid.desvio
    llamada = retirada - ingreso         # Bea espera a que la llamen
    otra = contestado + llamada + bogota.desvio + margen
    return una, otra


def suma(hora, ingreso, retirada):
    """Al principio hay 0 en Madrid y 100 en Bogotá."""
    en_madrid = 100 if ingreso <= hora else 0
    en_bogota = 0 if retirada <= hora else 100
    return en_madrid + en_bogota
# endregion


for nombre, reglas in (("relojes híbridos", con_hibridos),
                       ("con espera", con_espera)):
    ingreso, retirada = reglas(1000, 1050, Hibrido(80), Hibrido(-60))
    print(f"{nombre}: el ingreso lleva {ingreso}, y la retirada,",
          retirada)
    vistas = sorted({suma(hora, ingreso, retirada)
                     for hora in range(900, 1500)})
    print("  según la hora a la que se lea, la suma da", *vistas)
