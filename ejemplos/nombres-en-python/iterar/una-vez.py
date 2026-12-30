posiciones = [0, 10, 4]
velocidades = [3, -1, 0]
parejas = zip(posiciones, velocidades)

print("rápidas:", sum(abs(v) > 0 for x, v in parejas))
print("quietas:", sum(v == 0 for x, v in parejas))
