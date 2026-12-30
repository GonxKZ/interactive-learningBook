def contador():
    n = 0
    def suma():
        nonlocal n
        n = n + 1
        return n
    return suma
