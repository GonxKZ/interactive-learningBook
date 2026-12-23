def mas_que(umbral):
    return lambda v: v > umbral

velocidades = [3.0, -1.0, 4.0, -1.5, 5.0]
print(list(filter(mas_que(0), velocidades)))
print(list(filter(mas_que(3.5), velocidades)))
