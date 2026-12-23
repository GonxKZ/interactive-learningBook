import dis, sys

def cuenta(n):
    total = 0
    for i in range(n):
        total += i
    return total

cuenta(100_000)
print("JIT encendido:", sys._jit.is_enabled())
for orden in dis.get_instructions(cuenta, adaptive=True):
    if "JUMP" in orden.opname:
        print("vuelta del bucle:", orden.opname)
