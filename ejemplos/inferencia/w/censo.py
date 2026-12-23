"""Escribe todos los programas de hasta siete piezas, busca el tipo de cada uno y después lo ejecuta."""
from collections import Counter
from ejecuta import SaleMal, suma, valor_de
from ml import Constante, Funcion, Let, Llamada, Nombre
from tipos import INT, NoUnifica, flecha
from w import Esquema, deduce

# region: todos
def programas(piezas, conocidos=("suma",)):
    """Todos los de ese tamaño, con los nombres que se pueden usar en ese sitio."""
    if piezas == 1:
        yield from (Constante(1), Constante(True), *map(Nombre, conocidos))
        return
    nuevo = "xyzuvw"[len(conocidos) - 1]
    for cuerpo in programas(piezas - 1, (*conocidos, nuevo)):
        yield Funcion(nuevo, cuerpo)
    for delante in range(1, piezas - 1):
        for uno in programas(delante, conocidos):
            for otro in programas(piezas - 1 - delante, conocidos):
                yield Llamada(uno, otro)
            for cuerpo in programas(piezas - 1 - delante, (*conocidos, nuevo)):
                yield Let(nuevo, uno, cuerpo)
# endregion

# region: cuenta
def tiene_tipo(programa):
    try:
        deduce(programa, {"suma": Esquema(flecha(INT, flecha(INT, INT)))})
        return "con tipo"
    except NoUnifica:
        return "sin tipo"

def va_bien(programa):
    try:
        valor_de(programa, {"suma": suma})
        return "va bien"
    except SaleMal:
        return "sale mal"

cuenta = Counter((tiene_tipo(p), va_bien(p)) for piezas in range(1, 8) for p in programas(piezas))
for tipo in ("con tipo", "sin tipo"):
    print(tipo, *(f"{cuenta[tipo, resultado]:6} {resultado}" for resultado in ("va bien", "sale mal")))
# endregion
