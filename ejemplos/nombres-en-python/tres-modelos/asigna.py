class Particula:
    def __init__(self):
        self.x, self.v = 0, 3

# region: particula
p = Particula()
q = p
q.x = 9
print(f"p.x = {p.x}, q.x = {q.x}")
# endregion

n = 5
m = n
m = 6
print(f"n = {n}, m = {m}")
