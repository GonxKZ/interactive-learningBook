import copy

p = [0, 3]
caja = [p, p]
caja.append(caja)

copia = copy.deepcopy(caja)
print("¿es la p de antes?      ", copia[0] is p)
print("¿una sola p, dos veces? ", copia[0] is copia[1])
print("¿se contiene a sí misma?", copia[2] is copia)

n = 1000
print("¿el mismo 1000?         ", copy.deepcopy(n) is n)
