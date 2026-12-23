"""Un mensaje de Cap'n Proto hecho con mala intención."""

import struct

PALABRA = 8
ESTRUCTURA, LISTA = 0, 1


class Malo(Exception):
    pass


def a_lista(salto, cuantos):
    """Un puntero a una lista de punteros."""
    return struct.pack("<iI", salto << 2 | LISTA, cuantos << 3 | 6)


# region: bomba
def bomba(niveles, ancho):
    """En cada nivel hay una lista de punteros, y todos llevan a la misma
    lista del nivel siguiente. La última está llena de nulos."""
    palabras = [struct.pack("<iHH", 0, 0, 1), a_lista(0, ancho)]
    for nivel in range(1, niveles):
        palabras += [a_lista(ancho - 1 - i, ancho) for i in range(ancho)]
    return b"".join(palabras) + bytes(PALABRA * ancho)
# endregion


# region: lector
class Lector:
    def __init__(self, segmento, limite=64 * 2**20, hondo=64):
        self.segmento, self.hondo = segmento, hondo
        self.palabras = struct.unpack(f"<{len(segmento) // PALABRA}Q",
                                      segmento)
        self.quedan = limite // PALABRA

    def sigue(self, sitio, nivel):
        """Se comprueba un puntero justo cuando alguien lo sigue. Los
        sitios y lo que ocupan van en palabras."""
        salto, resto = struct.unpack_from("<iI", self.segmento,
                                          sitio * PALABRA)
        empieza = sitio + 1 + (salto >> 2)
        if salto & 3 == LISTA:
            ocupa = resto >> 3
        elif salto & 3 != ESTRUCTURA:
            raise Malo("lleva a otro segmento, y aquí solo hay uno")
        else:
            ocupa = (resto & 0xFFFF) + (resto >> 16)
        if not 0 <= empieza <= len(self.palabras) - ocupa:
            raise Malo("apunta fuera del segmento")
        if nivel > self.hondo:
            raise Malo(f"hay más de {self.hondo} punteros, uno dentro de otro")
        if ocupa > self.quedan:
            raise Malo("ha recorrido más de lo que se le permite")
        self.quedan -= ocupa
        return empieza, ocupa
# endregion

    def recorre(self, sitio=0, nivel=1):
        """Cuántos objetos hay, contando los que se repiten."""
        empieza, ocupa = self.sigue(sitio, nivel)
        return 1 + sum(self.recorre(hijo, nivel + 1)
                       for hijo in range(empieza, empieza + ocupa)
                       if self.palabras[hijo])


def prueba(que, segmento):
    lector = Lector(segmento)
    try:
        print(f"{que}: {lector.recorre()} objetos")
    except Malo as motivo:
        leido = (64 * 2**20 // PALABRA - lector.quedan) * PALABRA
        print(f"{que}: {motivo}")
        print(f"  el mensaje tiene {len(segmento)} bytes, y ha pasado"
              f" por {leido}")


if __name__ == "__main__":
    prueba("tres niveles de 4", bomba(3, 4))
    prueba("cinco niveles de 64", bomba(5, 64))
    prueba("cien niveles de 1", bomba(100, 1))
    prueba("un puntero cambiado",
           struct.pack("<iHH", 0, 0, 1) + a_lista(1000, 4) + bytes(32))
    print(f"\nlos cinco niveles enteros serían"
          f" {8 * sum(64**n for n in range(1, 6)):,} bytes"
          .replace(",", " "))
