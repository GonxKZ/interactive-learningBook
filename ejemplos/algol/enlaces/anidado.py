def baja(n, hazlo):
    def escribe():
        print(n)

    if n == 1:
        hazlo()
        escribe()
    else:
        baja(n - 1, escribe)


def nada():
    pass


baja(3, nada)
