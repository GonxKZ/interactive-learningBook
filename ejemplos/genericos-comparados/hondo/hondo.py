class Caja[T]:
    def __init__(self, dentro: T) -> None:
        self.dentro = dentro


def hondo[T](n: int, x: T) -> int:
    if n == 0:
        return 0
    return 1 + hondo(n - 1, Caja[T](x))


print(hondo(5, 7))
