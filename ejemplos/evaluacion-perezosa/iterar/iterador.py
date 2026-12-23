velocidades = [3, -1, 4]

# region: a-mano
it = iter(velocidades)
while True:
    try:
        v = next(it)
    except StopIteration:
        break
    print(v)
# endregion

# region: cuenta-atras
class CuentaAtras:
    def __init__(self, n):
        self.n = n

    def __iter__(self):
        return self

    def __next__(self):
        if self.n == 0:
            raise StopIteration
        self.n = self.n - 1
        return self.n + 1

print(list(CuentaAtras(3)))
# endregion
