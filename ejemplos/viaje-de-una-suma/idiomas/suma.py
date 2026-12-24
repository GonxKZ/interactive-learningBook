import dis


def suma(x):
    s = 0.0
    for v in x:
        s += v
    return s


def linea():
    """Las instrucciones que salen de `s += v`."""
    return [i.opname for i in dis.get_instructions(suma, adaptive=True) if i.positions.lineno == 7]


print("sin estrenar:", *linea())
suma([0.5] * 1000)
print("con float:   ", *linea())
