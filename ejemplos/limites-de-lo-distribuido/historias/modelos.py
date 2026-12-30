"""Qué historias permite cada promesa."""

from historia import lee
from lineal import lineal, ordena


# region: modelos
def secuencial(ops):
    """Cada cliente ve lo suyo en orden. El reloj de la pared no cuenta."""
    return ordena(ops, mismo_cliente)


def mismo_cliente(a, b):
    return a.quien == b.quien and a.recibe < b.pide


def influye(ops):
    """Los pares en los que uno ha podido influir en el otro: son del
    mismo cliente, o el segundo lee lo que escribió el primero."""
    pares = {(a, b) for a in ops for b in ops
             if mismo_cliente(a, b)
             or (a.que, b.que) == ("escribe", "lee") and a[4:] == b[4:]}
    while True:
        nuevos = {(a, d) for a, b in pares for c, d in pares if b == c}
        if nuevos <= pares:
            return pares
        pares |= nuevos


def causal(ops):
    """A cada cliente le basta un orden suyo, con sus lecturas y con las
    escrituras de todos, que respete lo que ha podido influir."""
    pares = influye(ops)
    return all(
        ordena([op for op in ops if op.quien == yo or op.que == "escribe"],
               lambda a, b: (a, b) in pares) is not None
        for yo in {op.quien for op in ops})
# endregion


HISTORIAS = {
    "una lectura atrasada": """
ana  x=1--
bea         x?0--
""",
    "dos escrituras a la vez, vistas al revés": """
ana  x=1--
bea  x=2--
caro        x?1-- x?2--
dani        x?2-- x?1--
""",
    "la respuesta sin la pregunta": """
ana  p=1--
bea        p?1-- r=1--
caro                    r?1-- p?0--
""",
    "cada uno pone lo suyo y no ve lo del otro": """
ana  x=1-- y?0--
bea  y=1-- x?0--
""",
}

if __name__ == "__main__":
    for titulo, texto in HISTORIAS.items():
        ops = lee(texto)
        print(f"{titulo}{texto}  → ", end="")
        print("   ".join(
            f"{nombre}: {'sí' if vale(ops) else 'no'}"
            for nombre, vale in (("linealizable", lineal),
                                 ("secuencial", secuencial),
                                 ("causal", causal))), "\n")
