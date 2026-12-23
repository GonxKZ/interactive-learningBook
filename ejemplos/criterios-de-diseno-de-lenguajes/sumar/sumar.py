# region: vector
class Vector:
    def __init__(self, x, y):
        self.x, self.y = x, y

    def __add__(self, otro):
        return Vector(self.x + otro.x, self.y + otro.y)
# endregion

# region: suma
a, b = 6, 7
print(a * b + 1)

x, y = 60000000000000000000, 70000000000000000000
print(x * y + 1)

fuerza = Vector(1, 2) + Vector(3, 4)
print(fuerza.x, fuerza.y)
# endregion
