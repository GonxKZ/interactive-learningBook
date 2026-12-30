import dis

def area(base, altura):
    return base * altura / 2

dis.dis(area)
print(area.__code__.co_code.hex(" ", 2))
