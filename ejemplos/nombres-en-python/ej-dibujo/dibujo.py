# region: programa
a = [0, 3]
b = [a, a, [0, 3]]
c = b.copy()
c[0] = 7
a.append(8)
b[2].append(9)
print(b)
print(c)
# endregion

# region: comprobar
listas = [a, b, c, b[0], b[1], b[2], c[1], c[2]]
print("listas distintas:", len({id(lista) for lista in listas}))
# endregion
