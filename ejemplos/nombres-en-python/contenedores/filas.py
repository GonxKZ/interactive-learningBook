tablero = [[0] * 3 for fila in range(2)]
tablero[0][0] = 9
print(tablero)
print("la misma fila:", tablero[0] is tablero[1])
