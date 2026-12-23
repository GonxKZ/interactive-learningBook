"""Se va la luz en mitad de una subida, y el móvil vuelve a intentarlo."""

from itertools import count


class SeVaLaLuz(Exception):
    pass


class Servicio:
    """Un almacén de fotos y un índice que dice de quién es cada una."""

    def __init__(self, luz):
        self.fotos, self.indice, self.luz = {}, [], luz
        self.numeros = count(1)

    def paso(self):
        if self.luz == 0:
            self.luz = -1
            raise SeVaLaLuz
        self.luz -= 1


# region: maneras
def apunta_y_guarda(servicio, foto, _):
    numero = next(servicio.numeros)
    servicio.indice.append(numero)
    servicio.paso()
    servicio.fotos[numero] = foto
    servicio.paso()


def guarda_y_apunta(servicio, foto, _):
    numero = next(servicio.numeros)
    servicio.fotos[numero] = foto
    servicio.paso()
    servicio.indice.append(numero)
    servicio.paso()


def con_el_numero_del_movil(servicio, foto, numero):
    servicio.fotos[numero] = foto              # otra vez es lo mismo
    servicio.paso()
    if numero not in servicio.indice:
        servicio.indice.append(numero)
    servicio.paso()
# endregion


# region: prueba
def prueba(sube, luz):
    """Sube una foto, y si no le contestan la vuelve a subir."""
    servicio = Servicio(luz)
    for _ in range(2):
        try:
            sube(servicio, "gato.jpg", "móvil-7f3a")
            break
        except SeVaLaLuz:
            pass
    rotas = sum(n not in servicio.fotos for n in servicio.indice)
    sobran = sum(n not in servicio.indice for n in servicio.fotos)
    return rotas, len(servicio.indice) - rotas, sobran
# endregion


print(f"{'':26}{'se corta':>12}{'fotos rotas':>13}{'se ven':>8}"
      f"{'nadie las ve':>14}")
for nombre, sube in (("apunta y guarda", apunta_y_guarda),
                     ("guarda y apunta", guarda_y_apunta),
                     ("con el número del móvil", con_el_numero_del_movil)):
    for cuando, luz in ("a medias", 0), ("al final", 1):
        rotas, se_ven, sobran = prueba(sube, luz)
        print(f"{nombre:26}{cuando:>12}{rotas:13}{se_ven:8}{sobran:14}")
