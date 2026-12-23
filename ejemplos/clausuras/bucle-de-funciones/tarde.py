from functools import partial

# region: botones
botones = []
for i in range(3):
    botones.append(lambda: i)
# endregion
print("tres botones:", [boton() for boton in botones])

i = 100
print("después de i = 100:", [boton() for boton in botones])

# region: arreglos
con_parametro = [lambda i=i: i for i in range(3)]

def crea(i):
    return lambda: i

con_fabrica = [crea(i) for i in range(3)]

def da(i):
    return i

con_partial = [partial(da, i) for i in range(3)]
# endregion

for nombre in ("con_parametro", "con_fabrica", "con_partial"):
    print(nombre, [boton() for boton in globals()[nombre]])
