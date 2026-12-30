import copy

def partida():
    jugada = 0
    while True:
        jugada += 1
        yield jugada

p = partida()
next(p)
next(p)
try:
    antes = copy.copy(p)
except TypeError as error:
    print("TypeError:", error)
print("y la partida sigue:", next(p))
