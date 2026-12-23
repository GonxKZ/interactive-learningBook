caja = [0, 3, 8]
uno = iter(caja)
otro = iter(caja)
print(next(uno), next(uno), next(otro))
print("iter(caja) da uno nuevo:", iter(caja) is not uno)
print("iter(uno) da el mismo:  ", iter(uno) is uno)
