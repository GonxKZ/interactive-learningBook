import copy

class Particula:
    def __init__(self):
        self.x, self.v = 0, 3

# region: particula
p = Particula()
q = copy.copy(p)
q.x = 9
print(f"p.x = {p.x}, q.x = {q.x}")
# endregion
