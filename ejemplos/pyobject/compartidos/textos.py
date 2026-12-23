import sys

a = "neutrino"
b = "neutrino"
c = "".join(["neu", "trino"])
print("escritos: ", a is b)
print("pegado:   ", a is c, a == c)
print("internado:", a is sys.intern(c))

def letra(texto, i):
    return texto[i]

for x in "a", "ñ", "€":
    print(x, letra("5" + x, 1) is letra(x + "5", 0))
