velocidades = [3, -1, 4]
total = sum(velocidades)
rapidas = (v for v in velocidades if v > 2)

velocidades.append(5)

print("el total es", total)
print("las rápidas son", list(rapidas))
