import dis

def doble(a):
    return a + a

def raro(a):
    return a + (a := 1)

dis.dis(doble)
print()
dis.dis(raro)
