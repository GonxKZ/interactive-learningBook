def dos_numeros():
    a = yield
    b = yield
    return a + b

def pares():
    while True:
        suma = yield from dos_numeros()
        print("suman", suma)

p = pares()
next(p)
for n in (1, 2, 30, 40):
    p.send(n)
