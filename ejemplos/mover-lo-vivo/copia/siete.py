import cheney
from cheney import MIDE, MITAD, dibuja, memoria, pide, raices, recoge

# region: objetos
f = pide("f")
e = pide("e", f)
d = pide("d", e)
c = pide("c", e)
x = pide("x", d)
b = pide("b", d, e)
a = pide("a", b, c)
memoria[f + 1] = a
raices["lista"] = a
# endregion

print("antes:", dibuja(0, MITAD), "\n")
recoge(MITAD)
print("\ndespués:", dibuja(MITAD, cheney.libre))
print("la primera celda de cada sitio viejo:", [memoria[sitio] for sitio in range(0, MITAD, MIDE)])
