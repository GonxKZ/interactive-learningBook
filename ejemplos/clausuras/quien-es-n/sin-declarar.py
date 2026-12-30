def contador():
    n = 0
    def suma():
        n = n + 1
        return n
    return suma

contador()()
