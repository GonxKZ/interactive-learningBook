"""Inventa círculos, mete una máquina y mira lo que tiene que pasar en
todos: que solo se muevan claves hacia ella."""

from random import Random

from anillo import Anillo


# region: propiedad
def solo_van_a_la_nueva(anillo, claves, nueva):
    antes = {clave: anillo.de_quien(clave) for clave in claves}
    anillo.entra(nueva)
    return all(anillo.de_quien(clave) in (vieja, nueva)
               for clave, vieja in antes.items())
# endregion


# region: a-distancias-iguales
class ADistanciasIguales(Anillo):
    """Para que no haya tramos anchos, los pone uno cada 2^64 / n."""

    def entra(self, maquina):
        quienes = [quien for _, quien in self.circulo] + [maquina]
        tramo = 2 ** 64 // len(quienes)
        self.circulo = [(n * tramo, quien)
                        for n, quien in enumerate(quienes)]
# endregion


# region: prueba
def primer_fallo(clase):
    for semilla in range(500):
        azar = Random(semilla)
        anillo = clase(puntos=azar.randint(1, 20))
        for n in range(azar.randint(1, 12)):
            anillo.entra(n)
        claves = [azar.random() for _ in range(200)]
        if not solo_van_a_la_nueva(anillo, claves, "nueva"):
            return f"falla con la semilla {semilla}"
    return "500 círculos y ningún fallo"
# endregion


if __name__ == "__main__":
    print("con puntos al azar  ", primer_fallo(Anillo))
    print("a distancias iguales", primer_fallo(ADistanciasIguales))
