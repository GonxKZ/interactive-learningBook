def contador():
    n = 0

    def suma():
        nonlocal n
        n = n + 1

    def lee():
        return n

    return suma, lee

suma, lee = contador()
suma()
suma()
print("lee() da", lee())

otra_suma, otra_lee = contador()
print("otra_lee() da", otra_lee())
