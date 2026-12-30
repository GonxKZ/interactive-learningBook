import sys

def cadena(marco):
    nombres = []
    while marco:
        nombres.append(marco.f_code.co_name)
        marco = marco.f_back
    return ", ".join(nombres[:-1])       # sin el módulo, que está siempre al final

def avisa(marco, que, _):
    if que == "return" and marco.f_code.co_name in ("cuenta", "tabla"):
        print("para", marco.f_code.co_name, "y detrás están:", cadena(marco))

def cuenta():
    for i in range(3):
        yield i

def tabla():
    for fila in range(2):
        yield from cuenta()

def main():
    t = tabla()
    sys.setprofile(avisa)                # llama a avisa cada vez que una función vuelve o para
    next(t)
    sys.setprofile(None)
    print("parada, detrás de cuenta está:", t.gi_yieldfrom.gi_frame.f_back)
    print("y detrás de tabla:", t.gi_frame.f_back)

main()
