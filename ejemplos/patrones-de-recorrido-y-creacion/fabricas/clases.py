"""En Python una clase es un valor, y se puede guardar en un diccionario."""


# region: clases
class Duende:
    vida = 20


class Mago:
    vida = 12


guaridas = {"cueva": Duende, "torre": Mago}
oleada = [guaridas[cual]() for cual in "cueva torre cueva".split()]
# endregion

print(", ".join(f"{type(m).__name__} con {m.vida}" for m in oleada))
