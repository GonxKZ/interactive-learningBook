import ctypes, gc

def cuenta(direccion):
    return ctypes.c_uint32.from_address(direccion).value

class Nodo:
    pass

gc.collect()
gc.disable()

# region: circulos
a, b, c, d, e = Nodo(), Nodo(), Nodo(), Nodo(), Nodo()
a.sigue, b.sigue, c.sigue = b, c, a       # un círculo de tres
d.sigue, e.sigue = e, d                   # y otro de dos
apunta = {"a": "b", "b": "c", "c": "a", "d": "e", "e": "d"}
donde = {"a": id(a), "b": id(b), "c": id(c), "d": id(d), "e": id(e)}
del b, c, d, e                            # solo a conserva su nombre
# endregion

# region: restar
quedan = {nombre: cuenta(donde[nombre]) for nombre in donde}
print("contadores:       ", quedan)
for otro in apunta.values():
    quedan[otro] -= 1
print("sin las de dentro:", quedan)
# endregion

# region: rescatar
vivos = [nombre for nombre in quedan if quedan[nombre] > 0]
for nombre in vivos:                      # crece mientras se recorre
    if apunta[nombre] not in vivos:
        vivos.append(apunta[nombre])
print("se salvan:", vivos)
print("sobran:   ", [n for n in quedan if n not in vivos])
# endregion

print("gc.collect() se lleva", gc.collect())
