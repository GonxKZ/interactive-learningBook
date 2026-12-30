import gc

def cuenta():
    for i in range(3):
        yield i

def tabla():
    for fila in range(2):
        c = cuenta()                     # sin yield from
        print(f"fila {fila}: cuenta está en la línea {c.gi_frame.f_lineno}, sin empezar, y sus variables son {c.gi_frame.f_locals}")

print("tabla devuelve:", tabla())
