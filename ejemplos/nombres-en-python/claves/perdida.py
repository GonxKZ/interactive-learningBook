class Particula:
    def __init__(self, x):
        self.x = x

    def __eq__(self, otra):
        return self.x == otra.x

    def __hash__(self):
        return hash(self.x)

p = Particula(0)
conjunto = {p}
print("está:", p in conjunto)

p.x = 3
print("está:", p in conjunto)
print("dentro hay", len(conjunto), "y es p:", p is list(conjunto)[0])
