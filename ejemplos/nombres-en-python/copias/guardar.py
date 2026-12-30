import copy

caja = [[0, 3], [10, -1]]     # cada partícula es [x, v]
otro_nombre = caja
otra_lista = caja.copy()
otra_entera = copy.deepcopy(caja)

for particula in caja:
    particula[0] += particula[1]
caja.append([5, 0])

print("otro nombre:", otro_nombre)
print("otra lista: ", otra_lista)
print("otra entera:", otra_entera)
