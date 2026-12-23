import sys

def contador():
    n = 0
    def suma():
        nonlocal n
        n = n + 1
        return n
    def lee():
        return n
    return suma, lee

suma, lee = contador()
suma()
print("variables libres de suma:", suma.__code__.co_freevars)
print("lo que hay en su celda:", suma.__closure__[0].cell_contents)
print("lee tiene la misma celda:", suma.__closure__[0] is lee.__closure__[0])
print("bytes: función", sys.getsizeof(suma), " tupla", sys.getsizeof(suma.__closure__),
      " celda", sys.getsizeof(suma.__closure__[0]))
