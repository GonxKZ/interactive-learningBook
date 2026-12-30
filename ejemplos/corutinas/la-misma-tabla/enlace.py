import sys

def quienes():
    marco, nombres = sys._getframe(1), []
    while marco:
        nombres.append(marco.f_code.co_name)
        marco = marco.f_back
    return ", ".join(nombres)

def cuenta():
    print("cuenta corre, y detrás de ella están:", quienes())
    yield 0

def tabla():
    yield from cuenta()

t = tabla()
next(t)
print("parada, detrás de cuenta está:", t.gi_yieldfrom.gi_frame.f_back)
print("y detrás de tabla:", t.gi_frame.f_back)

def sin_from():
    for fila in range(2):
        cuenta()

print("sin yield from, tabla devuelve:", sin_from())
