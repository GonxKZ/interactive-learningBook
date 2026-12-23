def cuadrados(n):
    s = 0
    for i in range(n):
        s += i * i
    return s


print(cuadrados(1000))
