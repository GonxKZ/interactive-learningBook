def di(lado, n):
    print(lado, end=" ")
    return n


v = [7, 7, 7]
v[di("izquierda", 0)] = di("derecha", 1)
print()
