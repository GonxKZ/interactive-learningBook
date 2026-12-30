import sys

fila = list(range(1000))
caja = [fila]
print("caja:", sys.getsizeof(caja))
print("fila:", sys.getsizeof(fila))
print("fila con sus números:",
      sys.getsizeof(fila) + sum(sys.getsizeof(n) for n in fila))
