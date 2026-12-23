def media():
    suma, cuantos = 0, 0
    resultado = None
    while True:
        x = yield resultado
        suma, cuantos = suma + x, cuantos + 1
        resultado = suma / cuantos

m = media()
next(m)
for x in (10, 20, 60):
    print("le mando", x, "y me da", m.send(x))
