def atender(conexion):
    while True:
        letras = int((yield))
        texto = ""
        while len(texto) < letras:
            texto += yield
        print(f"conexión {conexion}: {texto}")


a = atender(0)
next(a)
for letra in "4ho":
    a.send(letra)

print("esperando en la línea", a.gi_frame.f_lineno, "con", a.gi_frame.f_locals)
for letra in "la":
    a.send(letra)
