import dis
def cuenta(hasta):
    i = 0
    while i < hasta:
        yield i
        i = i + 1

dis.dis(cuenta)
