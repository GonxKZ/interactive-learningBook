import dis


def tupla():
    return ("lunes", "martes", "miércoles")


def lista():
    return ["lunes", "martes", "miércoles"]


print("tupla:", tupla() is tupla())
print("lista:", lista() is lista())
for f in (tupla, lista):
    print(f.__name__, *(i.opname for i in dis.get_instructions(f)))
