class Particula:
    def __init__(self, x: int, v: int) -> None:
        self.x = x
        self.v = v

    def mover(self) -> None:
        self.x = self.x + self.v


p = Particula("0", "3")
p.mover()
print(f"x = {p.x}")
