# region: clase
class Particula:
    def __init__(self, x, v):
        self.x = x
        self.v = v

    def __eq__(self, otra):
        if not isinstance(otra, Particula):
            return NotImplemented
        return (self.x, self.v) == (otra.x, otra.v)
# endregion


p = Particula(0, 3)
print(p == Particula(0, 3), p is Particula(0, 3))
print({p})
