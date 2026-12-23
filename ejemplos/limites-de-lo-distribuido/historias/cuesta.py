"""Lo que cuesta decir que no."""

from math import factorial

from historia import Op
from lineal import lineal, ordena

print("escrituras a la vez      órdenes   situaciones probadas")
for n in 2, 4, 6, 8, 10, 12, 14:
    ops = [Op(f"c{i}", 0, 10, "escribe", "x", i + 1) for i in range(n)]
    # Al acabar todas alguien lee, y le dicen un valor de nadie.
    ops.append(Op("ana", 20, 30, "lee", "x", 99))
    assert lineal(ops) is None
    print(f"{n:19} {factorial(n):12} {ordena.probadas:22}")
