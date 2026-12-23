"""Los tipos, las incógnitas y cómo se resuelve una igualdad entre dos."""
from dataclasses import dataclass, field

# region: tipos
@dataclass(eq=False)
class Incognita:
    numero: int
    es: object = None            # lo que se ha averiguado de ella, si se ha averiguado algo

@dataclass
class Tipo:
    nombre: str                  # int, bool, ->, * y, detrás de otro, ref
    partes: list = field(default_factory=list)

INT, BOOL = Tipo("int"), Tipo("bool")
def flecha(entra, sale): return Tipo("->", [entra, sale])
# endregion

class NoUnifica(Exception):
    pass

# region: unifica
def al_dia(tipo):
    """Si es una incógnita ya resuelta, lo que resultó ser."""
    while isinstance(tipo, Incognita) and tipo.es is not None:
        tipo = tipo.es
    return tipo

def aparece(incognita, tipo):
    tipo = al_dia(tipo)
    return tipo is incognita or isinstance(tipo, Tipo) and any(aparece(incognita, p) for p in tipo.partes)

def unifica(a, b):
    a, b = al_dia(a), al_dia(b)
    if a is b:
        return
    if isinstance(a, Incognita):
        if aparece(a, b):
            raise NoUnifica(f"{escribe(a)} tendría que ser {escribe(b)}, y se contiene a sí misma")
        a.es = b
    elif isinstance(b, Incognita):
        unifica(b, a)
    elif a.nombre != b.nombre:
        raise NoUnifica(f"{escribe(a)} no puede ser {escribe(b)}")
    else:
        for de_a, de_b in zip(a.partes, b.partes):
            unifica(de_a, de_b)
# endregion

def letra(cuantas):
    """'a, 'b… 'z, 'a1, 'b1…"""
    vuelta, lugar = divmod(cuantas, 26)
    return f"'{chr(ord('a') + lugar)}{vuelta or ''}"

def escribe(tipo, nombres=None):
    """Con `nombres`, las incógnitas que quedan salen como 'a, 'b… Sin ellos, con su número."""
    tipo = al_dia(tipo)
    if isinstance(tipo, Incognita):
        if nombres is None:
            return f"t{tipo.numero}"
        return nombres.setdefault(tipo.numero, letra(len(nombres)))
    if not tipo.partes:
        return tipo.nombre
    partes = [escribe(p, nombres) for p in tipo.partes]
    if len(partes) == 1:
        return f"{envuelve(tipo.partes[0], partes[0], '->', '*')} {tipo.nombre}"
    if tipo.nombre == "*":
        return " * ".join(envuelve(p, t, "->", "*") for p, t in zip(tipo.partes, partes))
    return f"{envuelve(tipo.partes[0], partes[0], '->')} -> {partes[1]}"

def envuelve(tipo, texto, *cuales):
    tipo = al_dia(tipo)
    return f"({texto})" if isinstance(tipo, Tipo) and tipo.nombre in cuales else texto
